let currentResults = null;
let currentInputs = null;

// Calculate ROI
document.getElementById('roi-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const inputs = {
    monthly_invoice_volume: +document.getElementById('monthly_invoice_volume').value,
    num_ap_staff: +document.getElementById('num_ap_staff').value,
    avg_hours_per_invoice: +document.getElementById('avg_hours_per_invoice').value,
    hourly_wage: +document.getElementById('hourly_wage').value,
    error_rate_manual: +document.getElementById('error_rate_manual').value,
    error_cost: +document.getElementById('error_cost').value,
    time_horizon_months: +document.getElementById('time_horizon_months').value,
    one_time_implementation_cost: +document.getElementById('one_time_implementation_cost').value
  };
  
  const res = await fetch('http://localhost:3000/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inputs)
  });
  
  const results = await res.json();
  currentResults = results;
  currentInputs = inputs;
  
  document.getElementById('monthly_savings').textContent = '$' + results.monthly_savings;
  document.getElementById('payback_months').textContent = results.payback_months;
  document.getElementById('roi_percentage').textContent = results.roi_percentage;
  document.getElementById('results').style.display = 'block';
});

// Save scenario
document.getElementById('save-btn').addEventListener('click', async () => {
  if (!currentResults) return alert('Calculate first!');
  
  const scenario_name = document.getElementById('scenario_name').value;
  await fetch('http://localhost:3000/scenarios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenario_name, inputs: currentInputs, results: currentResults })
  });
  
  alert('Saved!');
  loadScenarios();
});

// Download report
document.getElementById('download-btn').addEventListener('click', async () => {
  const email = prompt('Enter your email to download:');
  if (!email) return;
  
  const res = await fetch('http://localhost:3000/report/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, results: currentResults, inputs: currentInputs })
  });
  
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'roi-report.html';
  a.click();
});

// Load scenarios
async function loadScenarios() {
  const res = await fetch('http://localhost:3000/scenarios');
  const scenarios = await res.json();
  
  const list = document.getElementById('scenarios-list');
  list.innerHTML = scenarios.map(s => 
    `<div class="scenario-item" onclick="loadScenario(${s.id})">
      ${s.scenario_name} - ${new Date(s.created_at).toLocaleDateString()}
    </div>`
  ).join('');
}

async function loadScenario(id) {
  const res = await fetch(`http://localhost:3000/scenarios/${id}`);
  const scenario = await res.json();
  
  Object.keys(scenario.inputs).forEach(key => {
    const el = document.getElementById(key);
    if (el) el.value = scenario.inputs[key];
  });
  
  document.getElementById('scenario_name').value = scenario.scenario_name;
}

loadScenarios();