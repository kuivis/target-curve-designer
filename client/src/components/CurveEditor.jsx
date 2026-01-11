import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';

const CurveEditor = ({ data, onChange }) => {
    const svgRef = useRef(null);
    const [points, setPoints] = useState(data.breakpoints || []);
    const [focusedIdx, setFocusedIdx] = useState(null);

    // Update internal points when data changes (e.g. preset loaded)
    useEffect(() => {
        setPoints(data.breakpoints || []);
        setFocusedIdx(null);
    }, [data.breakpoints]);

    const margin = { top: 40, right: 40, bottom: 60, left: 60 };
    const width = 800 - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    // Scales
    const x = d3.scaleLog()
        .domain([20, 20000])
        .range([0, width]);

    const y = d3.scaleLinear()
        .domain([-10, 10]) // dB range
        .range([height, 0]);

    // Line generator
    const line = d3.line()
        .x(d => x(d.f))
        .y(d => y(d.db))
        .curve(d3.curveMonotoneX);

    // Handle adding a new point on click
    const handleSvgClick = (event) => {
        // Prevent adding point if we clicked on a dot (handled by dot logic)
        if (event.target.classList.contains('dot')) return;

        const [clickX, clickY] = d3.pointer(event, svgRef.current);
        // Adjust for margins
        const plotX = clickX - margin.left;
        const plotY = clickY - margin.top;

        // Check bounds
        if (plotX < 0 || plotX > width || plotY < 0 || plotY > height) return;

        const newF = x.invert(plotX);
        const newDb = y.invert(plotY);

        const newPoint = {
            f: parseFloat(newF.toPrecision(4)),
            db: Math.round(newDb * 10) / 10
        };

        const newPoints = [...points, newPoint].sort((a, b) => a.f - b.f);
        setPoints(newPoints);
        onChange(newPoints);
    };

    // Keyboard handlers
    const handleKeyDown = (e, idx) => {
        // Prevent scrolling for arrow keys
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
        }

        const step = e.shiftKey ? 1.0 : 0.1;
        let newDb = points[idx].db;
        let changed = false;

        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            // Prevent deleting first/last points if desired (Dirac usually requires endpoints)
            if (points.length > 2) {
                const newPoints = [...points];
                newPoints.splice(focusedIdx, 1);
                setPoints(newPoints);
                onChange(newPoints);
                setFocusedIdx(null); // Clear selection after delete
            }
            return;
        }

        if (changed) {
            // Clamp values if needed
            newDb = Math.max(-20, Math.min(20, newDb));

            const updatedPoints = [...points];
            updatedPoints[idx] = { ...updatedPoints[idx], db: Math.round(newDb * 10) / 10 };
            setPoints(updatedPoints);
            onChange(updatedPoints);
        }
    };

    useEffect(() => {
        if (!svgRef.current) return;

        const svg = d3.select(svgRef.current);

        // -- 1. Setup Groups (Run Once) --
        let g = svg.select(".main-group");
        if (g.empty()) {
            g = svg.append("g")
                .attr("class", "main-group")
                .attr("transform", `translate(${margin.left},${margin.top})`);

            g.append("g").attr("class", "grid-x");
            g.append("g").attr("class", "grid-y");
            g.append("g").attr("class", "axis-x");
            g.append("g").attr("class", "axis-y");
            g.append("path").attr("class", "curve-line")
                .attr("fill", "none")
                .attr("stroke", "#3b82f6")
                .attr("stroke-width", 2);
            g.append("text").attr("class", "label-x")
                .attr("text-anchor", "middle")
                .attr("fill", "#94a3b8")
                .text("Frequency (Hz)");
            g.append("text").attr("class", "label-y")
                .attr("text-anchor", "middle")
                .attr("fill", "#94a3b8")
                .text("Magnitude (dB)")
                .attr("transform", "rotate(-90)");
            g.append("g").attr("class", "dots-group");
        }

        // -- 2. Update Axes and Grids --
        g.select(".grid-x")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x)
                .ticks(10, ".0s")
                .tickSize(-height)
                .tickFormat("")
            )
            .style("stroke-opacity", 0.1)
            .style("color", "currentColor"); // Use current color for stroke

        g.select(".grid-y")
            .call(d3.axisLeft(y)
                .ticks(10)
                .tickSize(-width)
                .tickFormat("")
            )
            .style("stroke-opacity", 0.1)
            .style("color", "currentColor");

        g.select(".axis-x")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x).ticks(10, ".0s"))
            .style("color", "#94a3b8");

        g.select(".axis-y")
            .call(d3.axisLeft(y))
            .style("color", "#94a3b8");

        // Update Labels Position
        g.select(".label-x").attr("x", width / 2).attr("y", height + 40);
        g.select(".label-y").attr("x", -height / 2).attr("y", -40);

        // -- 3. Update Line --
        const path = g.select(".curve-line");
        path.datum(points).attr("d", line);

        // -- 4. Update Dots (Join Pattern) --
        const dotsGroup = g.select(".dots-group");

        // Use index as key to ensure stability if possible, or just default.
        const circles = dotsGroup.selectAll(".dot")
            .data(points, (d, i) => i); // Using index as key since we mutate points

        circles.join(
            enter => enter.append("circle")
                .attr("class", "dot")
                .attr("cursor", "grab")
                .attr("tabindex", 0)
                .style("outline", "none"),
            update => update,
            exit => exit.remove()
        )
            // Apply attributes that should be updated on re-render
            .attr("r", (d, i) => i === focusedIdx ? 8 : 6)
            .attr("fill", (d, i) => i === focusedIdx ? "#fbbf24" : "#3b82f6")
            .attr("stroke", "#fff")
            .attr("stroke-width", 2)
            .attr("cx", d => x(d.f))
            .attr("cy", d => y(d.db))
            // Re-attach drag listener to ensure closure has latest 'points' state
            .call(d3.drag()
                .on("start", (event, d) => {
                    const idx = points.indexOf(d);
                    setFocusedIdx(idx);
                    d3.select(event.sourceEvent.target).attr("cursor", "grabbing");
                })
                .on("drag", function (event, d) {
                    // Direct DOM manipulation for performance
                    // Calculate new dB value
                    let newDb = y.invert(event.y);
                    // Clamp
                    newDb = Math.max(-20, Math.min(20, newDb));

                    // Mutate current data object temporarily for immediate visual feedback
                    d.db = newDb;

                    // Update this circle's position
                    d3.select(this).attr("cy", y(d.db));

                    // Recalculate line with mutated data
                    path.attr("d", line(points));
                })
                .on("end", function (event, d) {
                    d3.select(event.sourceEvent.target).attr("cursor", "grab");

                    const finalDb = Math.round(d.db * 10) / 10;
                    const idx = points.indexOf(d);

                    const newPoints = points.map((p, i) => {
                        if (i === idx) return { ...p, db: finalDb };
                        return p;
                    });

                    setPoints(newPoints);
                    onChange(newPoints);
                })
            )
            .on("keydown", (event, d) => {
                const idx = points.indexOf(d);
                handleKeyDown(event, idx);
            })
            .on("click", (event, d) => {
                event.stopPropagation();
                setFocusedIdx(points.indexOf(d));
            });

    }, [points, focusedIdx, x, y, line]); // Re-render when points or focus changes

    const activePoint = (focusedIdx !== null && points[focusedIdx]) ? points[focusedIdx] : null;

    return (
        <div className="bg-white/5 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/10 relative overflow-hidden">
            {/* Background Gradient */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />

            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white tracking-tight">{data.name || 'Target Curve'}</h2>
                <div className="flex gap-2 text-xs text-slate-400">
                    <span className="px-2 py-1 bg-white/5 rounded">Shift + ↑/↓: ±1dB</span>
                    <span className="px-2 py-1 bg-white/5 rounded">↑/↓: ±0.1dB</span>
                    <span className="px-2 py-1 bg-white/5 rounded">Click to add point</span>
                </div>
            </div>

            <div className="overflow-x-auto rounded-lg bg-slate-900/50 p-4 border border-white/5">
                <svg
                    ref={svgRef}
                    width={width + margin.left + margin.right}
                    height={height + margin.top + margin.bottom}
                    className="mx-auto select-none"
                    onClick={handleSvgClick}
                />
            </div>
            <div className="mt-4 text-sm text-center text-slate-500 italic">
                {activePoint ? `Selected Point: ${activePoint.f}Hz, ${activePoint.db}dB` : "Click on a point to edit, or click empty space to add new."}
            </div>
        </div>
    );
};

export default CurveEditor;
