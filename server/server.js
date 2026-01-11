const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs-extra');
const path = require('path');
const { parseTargetCurve, stringifyTargetCurve } = require('./curveUtils');

const app = express();
const PORT = 3001;
const PRESETS_DIR = path.join(__dirname, 'presets');

app.use(cors()); // Enable CORS
app.use(bodyParser.json());

// Ensure presets directory exists
fs.ensureDirSync(PRESETS_DIR);

// List all presets
app.get('/api/presets', async (req, res) => {
    try {
        const files = await fs.readdir(PRESETS_DIR);
        const presets = files
            .filter(f => f.endsWith('.targetcurve') || f.endsWith('.txt'))
            .map(f => ({
                id: f,
                name: f.replace(/\.(targetcurve|txt)$/, '')
            }));
        res.json(presets);
    } catch (err) {
        res.status(500).json({ error: 'Failed to list presets' });
    }
});

// Get a specific preset parsed
app.get('/api/presets/:id', async (req, res) => {
    try {
        const filePath = path.join(PRESETS_DIR, req.params.id);
        const data = await parseTargetCurve(filePath);
        res.json({ id: req.params.id, ...data });
    } catch (err) {
        res.status(500).json({ error: 'Failed to read preset' });
    }
});

app.delete('/api/presets/:id', async (req, res) => {
    try {
        const filePath = path.join(PRESETS_DIR, req.params.id);
        // Security check: prevent directory traversal
        if (!filePath.startsWith(PRESETS_DIR)) {
            return res.status(403).json({ error: 'Invalid file path' });
        }

        await fs.unlink(filePath);
        res.json({ success: true });
    } catch (err) {
        console.error('Delete failed', err);
        res.status(500).json({ error: 'Failed to delete preset' });
    }
});

// Save a curve
app.post('/api/save', async (req, res) => {
    try {
        const { filename, curveData } = req.body;
        if (!filename || !curveData) {
            return res.status(400).json({ error: 'Missing filename or curveData' });
        }

        const safeFilename = filename.endsWith('.targetcurve') ? filename : `${filename}.targetcurve`;
        const filePath = path.join(PRESETS_DIR, safeFilename);
        const content = stringifyTargetCurve(curveData);

        await fs.writeFile(filePath, content, 'utf-8');
        res.json({ success: true, filename: safeFilename });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save curve' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
