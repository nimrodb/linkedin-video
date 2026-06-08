// Platform configuration presets
const platforms = {
    cbr8: {
        id: 'cbr8',
        name: 'Cisco cBR-8',
        defaultCadence: 180,
        defaultDeploy: 60,
        blastRadius: 1.0, // 100%
        description: 'End-of-Sale / Legacy OS',
        isLegacy: true
    },
    e6000: {
        id: 'e6000',
        name: 'CommScope E6000',
        defaultCadence: 210,
        defaultDeploy: 45,
        blastRadius: 1.0, // 100%
        description: 'Monolithic Chassis',
        isLegacy: true
    },
    legacy: {
        id: 'legacy',
        name: 'Other Legacy Chassis',
        defaultCadence: 270,
        defaultDeploy: 75,
        blastRadius: 1.0, // 100%
        description: 'Proprietary / Monolithic',
        isLegacy: true
    },
    hcos: {
        id: 'hcos',
        name: 'Harmonic cOS',
        defaultCadence: 7,
        defaultDeploy: 2,
        blastRadius: 0.005, // 0.5% (containerized isolation)
        description: 'Virtualized / CI-CD',
        isLegacy: false
    }
};

let currentPlatform = 'cbr8';

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    setPlatform('cbr8');
});

// Set platform and apply default values
function setPlatform(platformId) {
    currentPlatform = platformId;
    
    // Update active button classes
    const buttons = document.querySelectorAll('.platform-btn');
    buttons.forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.getElementById(`btn-${platformId}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    // Apply presets
    const p = platforms[platformId];
    
    const cadenceInput = document.getElementById('input-cadence');
    const deployInput = document.getElementById('input-deploy');
    const inputCard = document.getElementById('input-card');
    const resultsCard = document.getElementById('results-card');
    
    if (p.isLegacy) {
        // Enable inputs for legacy chassis so users can experiment
        cadenceInput.disabled = false;
        deployInput.disabled = false;
        
        // Remove cOS styling class
        inputCard.classList.remove('active-hcos');
        resultsCard.classList.remove('active-hcos');
        
        // Update input range UI
        cadenceInput.value = p.defaultCadence;
        deployInput.value = p.defaultDeploy;
        
        // Un-dim slider containers
        document.getElementById('group-cadence').style.opacity = '1';
        document.getElementById('group-deploy').style.opacity = '1';
    } else {
        // Disable inputs for cOS because its cadence is inherently continuous & automated
        cadenceInput.disabled = true;
        deployInput.disabled = true;
        
        // Add cOS styling class for visual polish
        inputCard.classList.add('active-hcos');
        resultsCard.classList.add('active-hcos');
        
        // Update input range UI to presets
        cadenceInput.value = p.defaultCadence;
        deployInput.value = p.defaultDeploy;
        
        // Dim the sliders to show they are locked/managed
        document.getElementById('group-cadence').style.opacity = '0.6';
        document.getElementById('group-deploy').style.opacity = '0.6';
    }
    
    updateCalculations();
}

// Calculate values based on current inputs
function updateCalculations() {
    const p = platforms[currentPlatform];
    
    // Read input values
    const nodes = parseInt(document.getElementById('input-nodes').value);
    
    let cadence = parseInt(document.getElementById('input-cadence').value);
    let deploy = parseInt(document.getElementById('input-deploy').value);
    
    // If it's cOS, force presets
    if (!p.isLegacy) {
        cadence = p.defaultCadence;
        deploy = p.defaultDeploy;
    }
    
    // Update Slider Value Displays
    document.getElementById('val-nodes').innerText = nodes.toLocaleString();
    
    if (!p.isLegacy) {
        document.getElementById('val-cadence').innerText = "Continuous (7d)";
        document.getElementById('val-deploy').innerText = "Automated (2d)";
    } else {
        document.getElementById('val-cadence').innerText = `${cadence} days`;
        document.getElementById('val-deploy').innerText = `${deploy} days`;
    }
    
    // 1. Exposure Window Calculation
    // Avg exposure is (cadence / 2) + deploy time
    const avgExposure = (cadence / 2) + deploy;
    document.getElementById('res-exposure').innerText = `${Math.round(avgExposure)} Days`;
    
    // Update Exposure Bar
    const exposureBar = document.getElementById('bar-exposure');
    // Max scale of exposure window is ~260 days for visualization
    const exposurePercent = Math.min((avgExposure / 260) * 100, 100);
    exposureBar.style.width = `${exposurePercent}%`;
    
    // 2. Blast Radius
    const blastPercent = p.blastRadius * 100;
    if (p.isLegacy) {
        document.getElementById('res-blast').innerText = '100% (Monolithic OS)';
        document.getElementById('bar-blast').style.width = '100%';
        document.getElementById('bar-blast').className = 'progress-bar-fill critical';
    } else {
        document.getElementById('res-blast').innerText = '< 1% (Container Node)';
        document.getElementById('bar-blast').style.width = '1%';
        document.getElementById('bar-blast').className = 'progress-bar-fill secure';
    }
    
    // 3. Expected Probability of Exploit based on Exposure Window
    let exploitProbability = 0.01; // 1% for ultra-short windows
    if (avgExposure > 180) {
        exploitProbability = 0.90;
    } else if (avgExposure > 120) {
        exploitProbability = 0.75;
    } else if (avgExposure > 60) {
        exploitProbability = 0.50;
    } else if (avgExposure > 30) {
        exploitProbability = 0.30;
    } else if (avgExposure > 10) {
        exploitProbability = 0.15;
    }
    
    // 4. Financial Breach Cost calculation
    // expected cost = nodes * blast_radius * cost_per_node * probability
    const costPerNode = 12000;
    const affectedNodes = nodes * p.blastRadius;
    const expectedCost = Math.round(affectedNodes * costPerNode * exploitProbability);
    
    // Update Financial text display
    document.getElementById('res-financial').innerText = `$${expectedCost.toLocaleString()}`;
    
    // Update Financial Bar
    const financialBar = document.getElementById('bar-financial');
    // Max cost scale is 2000 nodes * $12,000 * 0.9 = $21,600,000
    const financialPercent = Math.max(Math.min((expectedCost / 5000000) * 100, 100), 1);
    financialBar.style.width = `${financialPercent}%`;
    
    // Determine Security Grade
    const gradeBadge = document.getElementById('grade-badge');
    const scoreText = document.getElementById('score-text');
    
    let grade = 'F';
    let gradeClass = '';
    let statusMsg = '';
    
    if (!p.isLegacy) {
        grade = 'A+';
        gradeClass = 'grade-a';
        statusMsg = 'Secure AI-Native Defense';
        
        exposureBar.className = 'progress-bar-fill secure';
        financialBar.className = 'progress-bar-fill secure';
    } else {
        if (avgExposure <= 15) {
            grade = 'A';
            gradeClass = 'grade-a';
            statusMsg = 'Aggressive Shielding';
            
            exposureBar.className = 'progress-bar-fill secure';
            financialBar.className = 'progress-bar-fill secure';
        } else if (avgExposure <= 45) {
            grade = 'B';
            gradeClass = 'grade-b';
            statusMsg = 'Moderate Risk';
            
            exposureBar.className = 'progress-bar-fill warning';
            financialBar.className = 'progress-bar-fill warning';
        } else if (avgExposure <= 90) {
            grade = 'C';
            gradeClass = '';
            statusMsg = 'Elevated Exploit Risk';
            
            exposureBar.className = 'progress-bar-fill warning';
            financialBar.className = 'progress-bar-fill warning';
        } else if (avgExposure <= 135) {
            grade = 'D';
            gradeClass = '';
            statusMsg = 'High Exposure Vulnerability';
            
            exposureBar.className = 'progress-bar-fill critical';
            financialBar.className = 'progress-bar-fill critical';
        } else {
            grade = 'F';
            gradeClass = '';
            statusMsg = 'Extreme Vulnerability Risk';
            
            exposureBar.className = 'progress-bar-fill critical';
            financialBar.className = 'progress-bar-fill critical';
        }
    }
    
    // Update Grade UI
    gradeBadge.innerText = grade;
    gradeBadge.className = `grade-badge ${gradeClass}`;
    scoreText.innerText = statusMsg;
    
    // Dynamic Action Box recommendation
    const actionBox = document.getElementById('action-box');
    const actionIcon = document.getElementById('action-icon');
    const actionTitle = document.getElementById('action-title');
    const actionDesc = document.getElementById('action-desc');
    
    if (grade === 'A+') {
        actionBox.className = 'action-box secure';
        actionIcon.innerText = '🛡️';
        actionTitle.innerText = 'Secure AI-Native Posture';
        actionDesc.innerText = 'Harmonic cOS isolates your network edge using containerized microservices and supports continuous, hitless CI/CD updates. Your vulnerability exposure window is under a week, and blast radius is restricted to individual nodes (<1%).';
    } else if (grade === 'A' || grade === 'B') {
        actionBox.className = 'action-box';
        actionIcon.innerText = 'ℹ️';
        actionTitle.innerText = 'Chassis Architecture Constraints';
        actionDesc.innerText = `Even with fast patching, your legacy hardware chassis has a 100% blast radius. If a zero-day is exploited, the entire chassis will be compromised. Migrating to cOS is recommended to achieve true container isolation.`;
    } else if (grade === 'C' || grade === 'D') {
        actionBox.className = 'action-box';
        actionIcon.innerText = '⚠️';
        actionTitle.innerText = 'High Vulnerability Exposure';
        actionDesc.innerText = `Your current settings leave an exposure window of ${Math.round(avgExposure)} days. Because your chassis runs a monolithic operating system, a single exploit exposes 100% of your nodes to compromise. Virtualization is recommended.`;
    } else {
        actionBox.className = 'action-box';
        actionIcon.innerText = '⚠️';
        actionTitle.innerText = 'Critical Migration Mandatory';
        actionDesc.innerText = `Staying on an EOL or legacy chassis with a monolithic kernel means zero-day exploits discovered at AI-speed remain unshielded in your network for an average of ${Math.round(avgExposure / 30)} months. Immediate software virtualization with Harmonic cOS is required to secure your subscribers.`;
    }
}
