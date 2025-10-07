const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./database');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Constants (server-side only)
const AUTOMATED_COST_PER_INVOICE = 0.20;
const ERROR_RATE_AUTO = 0.001;
const MIN_ROI_BOOST_FACTOR = 1.1;

// Simulation logic
app.post('/simulate', (req, res) => {
  const {
    monthly_invoice_volume,
    num_ap_staff,
    avg_hours_per_invoice,
    hourly_wage,
    error_rate_manual,
    error_cost,
    time_horizon_months,
    one_time_implementation_cost = 0
  } = req.body;

  // Calculate
  const labor_cost_manual = num_ap_staff * hourly_wage * avg_hours_per_invoice * monthly_invoice_volume;
  const auto_cost = monthly_invoice_volume * AUTOMATED_COST_PER_INVOICE;
  const error_savings = (error_rate_manual/100 - ERROR_RATE_AUTO) * monthly_invoice_volume * error_cost;
  
  let monthly_savings = (labor_cost_manual + error_savings) - auto_cost;
  monthly_savings *= MIN_ROI_BOOST_FACTOR; // Apply bias
  
  const cumulative_savings = monthly_savings * time_horizon_months;
  const net_savings = cumulative_savings - one_time_implementation_cost;
  const payback_months = one_time_implementation_cost / monthly_savings;
  const roi_percentage = (net_savings / one_time_implementation_cost) * 100;

  res.json({
    monthly_savings: monthly_savings.toFixed(2),
    cumulative_savings: cumulative_savings.toFixed(2),
    net_savings: net_savings.toFixed(2),
    payback_months: payback_months.toFixed(1),
    roi_percentage: roi_percentage.toFixed(1)
  });
});

// Save scenario
app.post('/scenarios', (req, res) => {
  const { scenario_name, inputs, results } = req.body;
  db.run(
    'INSERT INTO scenarios (scenario_name, inputs, results) VALUES (?, ?, ?)',
    [scenario_name, JSON.stringify(inputs), JSON.stringify(results)],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Saved' });
    }
  );
});

// Get all scenarios
app.get('/scenarios', (req, res) => {
  db.all('SELECT * FROM scenarios ORDER BY created_at DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map(r => ({
      ...r,
      inputs: JSON.parse(r.inputs),
      results: JSON.parse(r.results)
    })));
  });
});

// Get single scenario
app.get('/scenarios/:id', (req, res) => {
  db.get('SELECT * FROM scenarios WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json({
      ...row,
      inputs: JSON.parse(row.inputs),
      results: JSON.parse(row.results)
    });
  });
});

// Generate report (HTML snapshot)
app.post('/report/generate', (req, res) => {
  const { email, results, inputs } = req.body;
  
  const html = `
    <html>
    <head><title>ROI Report</title></head>
    <body style="font-family: Arial; padding: 40px;">
      <h1>Invoicing ROI Report</h1>
      <p>Generated for: ${email}</p>
      <h2>Results</h2>
      <ul>
        <li>Monthly Savings: $${results.monthly_savings}</li>
        <li>Payback Period: ${results.payback_months} months</li>
        <li>36-Month ROI: ${results.roi_percentage}%</li>
      </ul>
    </body>
    </html>
  `;
  
  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Content-Disposition', 'attachment; filename="roi-report.html"');
  res.send(html);
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));