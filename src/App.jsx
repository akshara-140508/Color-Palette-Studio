
import { useState, useEffect } from "react";
import "./App.css";

function getRandomColor() {
  return "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0").toUpperCase();
}

function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function createPalette() {
  return Array.from({ length: 5 }, () => ({
    hex: getRandomColor(),
    locked: false
  }));
}

function getHarmony(color, type) {
  const { r, g, b } = hexToRgb(color);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;

  let h = 0;
  const s = max === 0 ? 0 : diff / max;
  const v = max / 255;

  if (diff !== 0) {
    if (max === r) h = ((g - b) / diff) % 6;
    else if (max === g) h = (b - r) / diff + 2;
    else h = (r - g) / diff + 4;
  }

  h = h * 60;
  if (h < 0) h += 360;

  if (type === "Monochromatic") {
    return [
      rgbToHex(r * 0.35, g * 0.35, b * 0.35),
      rgbToHex(r * 0.6, g * 0.6, b * 0.6),
      color,
      rgbToHex(r + (255 - r) * 0.35, g + (255 - g) * 0.35, b + (255 - b) * 0.35),
      rgbToHex(r + (255 - r) * 0.65, g + (255 - g) * 0.65, b + (255 - b) * 0.65)
    ];
  }

  let angles = [];

  if (type === "Complementary") angles = [0, 180, 0, 180, 0];
  if (type === "Analogous") angles = [-60, -30, 0, 30, 60];
  if (type === "Triadic") angles = [0, 120, 240, 120, 240];

  return angles.map((angle) => {
    const newHue = (h + angle + 360) % 360;
    const c = v * s;
    const x = c * (1 - Math.abs((newHue / 60) % 2 - 1));
    const m = v - c;

    let red = 0;
    let green = 0;
    let blue = 0;

    if (newHue < 60) [red, green, blue] = [c, x, 0];
    else if (newHue < 120) [red, green, blue] = [x, c, 0];
    else if (newHue < 180) [red, green, blue] = [0, c, x];
    else if (newHue < 240) [red, green, blue] = [0, x, c];
    else if (newHue < 300) [red, green, blue] = [x, 0, c];
    else [red, green, blue] = [c, 0, x];

    return rgbToHex((red + m) * 255, (green + m) * 255, (blue + m) * 255);
  });
}

function getBrightness(hex) {
  const { r, g, b } = hexToRgb(hex);

  const values = [r, g, b].map((value) => {
    value /= 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });

  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

function getContrast(color1, color2) {
  const brightness1 = getBrightness(color1);
  const brightness2 = getBrightness(color2);
  const lighter = Math.max(brightness1, brightness2);
  const darker = Math.min(brightness1, brightness2);

  return ((lighter + 0.05) / (darker + 0.05)).toFixed(2);
}

function App() {
  const [palette, setPalette] = useState(createPalette);
  const [savedPalettes, setSavedPalettes] = useState(() => {
    return JSON.parse(localStorage.getItem("savedPalettes")) || [];
  });
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });
  const [copiedColor, setCopiedColor] = useState("");
  const [harmonyType, setHarmonyType] = useState("Complementary");
  const [baseColor, setBaseColor] = useState("#527E83");
  const [textColor, setTextColor] = useState("#276678");
  const [backgroundColor, setBackgroundColor] = useState("#FFFFFF");

  const colors = palette.map((color) => color.hex);
  const contrastRatio = getContrast(textColor, backgroundColor);

  useEffect(() => {
    localStorage.setItem("savedPalettes", JSON.stringify(savedPalettes));
  }, [savedPalettes]);

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
  }, [darkMode]);

  function generatePalette() {
    setPalette((current) =>
      current.map((color) =>
        color.locked ? color : { hex: getRandomColor(), locked: false }
      )
    );
  }

  function toggleLock(index) {
    setPalette((current) =>
      current.map((color, i) =>
        i === index ? { ...color, locked: !color.locked } : color
      )
    );
  }

  function changeColor(index, hex) {
    setPalette((current) =>
      current.map((color, i) =>
        i === index ? { ...color, hex: hex.toUpperCase() } : color
      )
    );
  }

  async function copyColor(hex) {
    await navigator.clipboard.writeText(hex);
    setCopiedColor(hex);
    setTimeout(() => setCopiedColor(""), 1500);
  }

  function savePalette() {
    const newPalette = {
      id: Date.now(),
      colors: colors
    };

    setSavedPalettes((current) => [newPalette, ...current]);
  }

  function deletePalette(id) {
    setSavedPalettes((current) => current.filter((item) => item.id !== id));
  }

  function loadPalette(colors) {
    setPalette(colors.map((hex) => ({ hex, locked: false })));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function generateHarmony() {
    const harmonyColors = getHarmony(baseColor, harmonyType);
    setPalette(harmonyColors.map((hex) => ({ hex, locked: false })));
  }

  function exportCSS() {
    const css = `:root {\n${colors.map((hex, index) => `  --color-${index + 1}: ${hex};`).join("\n")}\n}`;
    const blob = new Blob([css], { type: "text/css" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "color-palette.css";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function exportPNG() {
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 300;

    const context = canvas.getContext("2d");
    const width = canvas.width / colors.length;

    colors.forEach((hex, index) => {
      context.fillStyle = hex;
      context.fillRect(index * width, 0, width, 220);
      context.fillStyle = "#FFFFFF";
      context.font = "bold 22px Arial";
      context.fillText(hex, index * width + 20, 260);
    });

    const link = document.createElement("a");
    link.download = "color-palette.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <nav className="navbar">
        <div className="logo">
          <div className="logo-icon">C</div>
          <span>Color Palette Studio</span>
        </div>

        <button className="theme-btn" onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? "☀ Light Mode" : "☾ Dark Mode"}
        </button>
      </nav>

      <main className="container">
        <section className="hero">
          <span className="eyebrow">YOUR CREATIVE COLOR SPACE</span>
          <h1>Discover. Create. <span>Capture Colours.</span></h1>
          <p>Explore beautiful colour combinations and create palettes that inspire your next design.</p>
        </section>

        <section className="generator">
          <div className="section-heading">
            <div>
              <h2>Your Color Palette</h2>
              <p>Lock your favourite colours and generate new combinations.</p>
            </div>
            <span className="color-count">5 COLORS</span>
          </div>

          <div className="palette">
            {palette.map((color, index) => (
              <div className="color-card" key={index}>
                <div className="color-display" style={{ backgroundColor: color.hex }}>
                  <button className="lock-btn" onClick={() => toggleLock(index)}>
                    {color.locked ? "🔒" : "🔓"}
                  </button>

                  <input
                    type="color"
                    value={color.hex}
                    onChange={(e) => changeColor(index, e.target.value)}
                    className="color-picker"
                  />
                </div>

                <div className="color-info">
                  <span className="hex-code">{color.hex}</span>
                  <button className="copy-btn" onClick={() => copyColor(color.hex)}>
                    {copiedColor === color.hex ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="palette-actions">
            <button className="generate-btn" onClick={generatePalette}>↻ Generate Palette</button>
            <button className="save-btn" onClick={savePalette}>♡ Save Palette</button>
          </div>
        </section>

        <section className="feature-section">
          <div className="section-heading">
            <div>
              <h2>Live Design Preview</h2>
              <p>Preview your current palette in a sample website design.</p>
            </div>
          </div>

          <div className="live-preview" style={{ backgroundColor: colors[0], color: colors[4] }}>
            <div className="preview-navbar" style={{ backgroundColor: colors[1] }}>
              <h3>Creative Studio</h3>
              <span>Home　 About　 Contact</span>
            </div>

            <div className="preview-content">
              <h1>Design Your World</h1>
              <p>Bring your ideas to life with beautiful colours.</p>
              <button style={{ backgroundColor: colors[2], color: colors[4] }}>Get Started</button>
            </div>

            <div className="preview-cards">
              {colors.slice(1, 4).map((hex, index) => (
                <div key={index} style={{ backgroundColor: hex, color: colors[4] }}>
                  <h3>Design Card {index + 1}</h3>
                  <p>Explore creative colour combinations.</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="feature-section">
          <div className="section-heading">
            <div>
              <h2>Color Harmony Generator</h2>
              <p>Create matching colour combinations using colour harmony rules.</p>
            </div>
          </div>

          <div className="feature-controls">
            <label>
              Base Color
              <input type="color" value={baseColor} onChange={(e) => setBaseColor(e.target.value)} />
              <span>{baseColor}</span>
            </label>

            <label>
              Harmony Type
              <select value={harmonyType} onChange={(e) => setHarmonyType(e.target.value)}>
                <option>Complementary</option>
                <option>Analogous</option>
                <option>Triadic</option>
                <option>Monochromatic</option>
              </select>
            </label>

            <button className="generate-btn" onClick={generateHarmony}>Generate Harmony</button>
          </div>
        </section>

        <section className="feature-section">
          <div className="section-heading">
            <div>
              <h2>Contrast Checker</h2>
              <p>Check the readability of text against a background colour.</p>
            </div>
          </div>

          <div className="feature-controls">
            <label>
              Text Color
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
              <span>{textColor}</span>
            </label>

            <label>
              Background Color
              <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} />
              <span>{backgroundColor}</span>
            </label>
          </div>

          <div className="contrast-preview" style={{ color: textColor, backgroundColor }}>
            <h3>Readable Design Preview</h3>
            <p>This text shows how your selected colours look together.</p>
            <strong>Contrast Ratio: {contrastRatio}:1</strong>
          </div>

          <div className="contrast-result">
            <span>Normal Text: {Number(contrastRatio) >= 4.5 ? "PASS" : "FAIL"}</span>
            <span>Large Text: {Number(contrastRatio) >= 3 ? "PASS" : "FAIL"}</span>
            <span>AAA Normal: {Number(contrastRatio) >= 7 ? "PASS" : "FAIL"}</span>
          </div>
        </section>

        <section className="feature-section">
          <div className="section-heading">
            <div>
              <h2>Export Palette</h2>
              <p>Download your colour palette for use in other design projects.</p>
            </div>
          </div>

          <div className="palette-actions">
            <button className="generate-btn" onClick={exportCSS}>Download CSS</button>
            <button className="save-btn" onClick={exportPNG}>Download PNG</button>
          </div>
        </section>

        <section className="collections">
          <div className="section-heading">
            <div>
              <h2>My Collections</h2>
              <p>Your saved colour combinations in one place.</p>
            </div>
            <span className="collection-count">{savedPalettes.length} SAVED</span>
          </div>

          {savedPalettes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">♡</div>
              <h3>No palettes saved yet</h3>
              <p>Create a beautiful palette and save it to your collection.</p>
            </div>
          ) : (
            <div className="saved-grid">
              {savedPalettes.map((item) => (
                <div className="saved-card" key={item.id}>
                  <div className="saved-colors">
                    {item.colors.map((hex, index) => (
                      <div key={index} className="saved-color" style={{ backgroundColor: hex }} title={hex} />
                    ))}
                  </div>

                  <div className="saved-info">
                    <div>
                      <h3>Color Palette</h3>
                      <p>{item.colors.join(" · ")}</p>
                    </div>
                    <div className="saved-actions">
                      <button onClick={() => loadPalette(item.colors)}>Use</button>
                      <button className="delete-btn" onClick={() => deletePalette(item.id)}>✕</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        <div className="footer-logo">Color Palette Studio</div>
        <p>Discover. Create. Capture Colours.</p>
        <span>Made for creative minds.</span>
      </footer>
    </div>
  );
}

export default App;
