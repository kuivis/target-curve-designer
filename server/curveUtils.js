const fs = require('fs-extra');
const path = require('path');

/**
 * Parses a Dirac .targetcurve file into a JSON object.
 * @param {string} filePath 
 * @returns {Object}
 */
async function parseTargetCurve(filePath) {
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split(/\r?\n/);
    
    const data = {
        name: '',
        deviceName: '',
        breakpoints: [],
        lowLimit: null,
        highLimit: null
    };

    let currentSection = '';

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        if (line === 'NAME') {
            currentSection = 'NAME';
        } else if (line === 'DEVICENAME') {
            currentSection = 'DEVICENAME';
        } else if (line === 'BREAKPOINTS') {
            currentSection = 'BREAKPOINTS';
        } else if (line === 'LOWLIMIT HZ') {
            currentSection = 'LOWLIMIT HZ';
        } else if (line === 'HIGHLIMIT HZ') {
            currentSection = 'HIGHLIMIT HZ';
        } else {
            switch (currentSection) {
                case 'NAME':
                    data.name = line;
                    break;
                case 'DEVICENAME':
                    data.deviceName = line;
                    break;
                case 'BREAKPOINTS':
                    const parts = line.split(/\s+/);
                    if (parts.length >= 2) {
                        data.breakpoints.push({
                            f: parseFloat(parts[0]),
                            db: parseFloat(parts[1])
                        });
                    }
                    break;
                case 'LOWLIMIT HZ':
                    data.lowLimit = parseFloat(line);
                    break;
                case 'HIGHLIMIT HZ':
                    data.highLimit = parseFloat(line);
                    break;
            }
        }
    }

    return data;
}

/**
 * Stringifies a JSON object into the Dirac .targetcurve format.
 * @param {Object} data 
 * @returns {string}
 */
function stringifyTargetCurve(data) {
    let output = '';
    
    output += 'NAME\n' + (data.name || 'Unnamed Curve') + '\n\n';
    output += 'DEVICENAME\n' + (data.deviceName || '') + '\n\n';
    
    output += 'BREAKPOINTS\n';
    data.breakpoints.forEach(bp => {
        output += `${bp.f} ${bp.db}\n`;
    });
    output += '\n';

    if (data.lowLimit !== null && data.lowLimit !== undefined) {
        output += 'LOWLIMIT HZ\n' + data.lowLimit + '\n\n';
    }
    
    if (data.highLimit !== null && data.highLimit !== undefined) {
        output += 'HIGHLIMIT HZ\n' + data.highLimit + '\n\n';
    }

    return output;
}

module.exports = {
    parseTargetCurve,
    stringifyTargetCurve
};
