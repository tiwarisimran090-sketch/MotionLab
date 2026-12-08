
const model = document.getElementById("model");
const scene = document.getElementById("scene");
const viewport = document.getElementById("viewport");

const $ = id => document.getElementById(id);

let rx = -18;
let ry = 0;
let speed = 1;
let paused = false;
let dragging = false;
let lastX = 0;
let lastY = 0;
let solidMode = true;
let animationFrame;

let currentShape = "sphere";

const defaultSettings = {
    shape: "sphere",
    color: "#16d9b0",
    background: "#080b12",
    detail: 24,
    size: 100,
    speed: 1,
    light: 70
};

// Color helpers
function shadeColor(hex, percent) {
    const num = parseInt(hex.slice(1), 16);

    let r = (num >> 16) & 255;
    let g = (num >> 8) & 255;
    let b = num & 255;

    r = Math.max(0, Math.min(255, r + percent));
    g = Math.max(0, Math.min(255, g + percent));
    b = Math.max(0, Math.min(255, b + percent));

    return `rgb(${r},${g},${b})`;
}

function applyMaterial() {
    const color = $("color").value;
    const light = Number($("light").value);

    model.style.setProperty("--material", color);
    model.style.setProperty(
        "--material-light",
        shadeColor(color, light * 1.2)
    );
    model.style.setProperty(
        "--material-dark",
        shadeColor(color, -light)
    );
    model.style.setProperty(
        "--material-glow",
        color + Math.round(light * 1.5).toString(16).padStart(2, "0")
    );

    model.classList.toggle("solid", solidMode);
    model.classList.toggle("wire", !solidMode);

    document.body.style.background = $("background").value;
}

// Create elements
function addElement(className, styles = {}) {
    const el = document.createElement("div");
    el.className = className;

    Object.entries(styles).forEach(([key, value]) => {
        el.style[key] = value;
    });

    model.appendChild(el);
    return el;
}

// Sphere / globe
function createSphere(detail) {
    addElement("globe");

    // Latitude rings
    for (let i = 1; i < detail; i++) {
        const latitude = -Math.PI / 2 +
            (Math.PI * i / detail);

        const radius = 220 * Math.cos(latitude);
        const y = -110 * Math.sin(latitude);

        addElement("globe-line", {
            width: `${radius}px`,
            height: `${radius}px`,
            left: `${130 - radius / 2}px`,
            top: `${130 + y - radius / 2}px`
        });
    }

    // Longitude rings
    for (let i = 0; i < detail; i++) {
        addElement("globe-line", {
            transform: `rotateY(${i * 180 / detail}deg)`
        });
    }
}

// Cube
function createCube() {
    const faces = [
        ["translateZ(85px)", "front"],
        ["rotateY(180deg) translateZ(85px)", "back"],
        ["rotateY(90deg) translateZ(85px)", "right"],
        ["rotateY(-90deg) translateZ(85px)", "left"],
        ["rotateX(90deg) translateZ(85px)", "top"],
        ["rotateX(-90deg) translateZ(85px)", "bottom"]
    ];

    faces.forEach(([transform]) => {
        addElement("part cube-face", {
            transform,
            background: "linear-gradient(135deg,var(--material-light),var(--material-dark))"
        });
    });
}

// Cylinder
function createCylinder(detail) {
    const radius = 90;
    const circumference = 2 * Math.PI * radius;
    const panelWidth = circumference / detail;

    for (let i = 0; i < detail; i++) {
        addElement("part cylinder-panel", {
            width: `${panelWidth + 1}px`,
            left: `${130 - panelWidth / 2}px`,
            transform: `rotateY(${i * 360 / detail}deg) translateZ(${radius}px)`
        });
    }

    addElement("part cylinder-cap", {
        transform: "rotateX(90deg) translateZ(90px)"
    });

    addElement("part cylinder-cap", {
        transform: "rotateX(-90deg) translateZ(90px)"
    });
}

// Torus
function createTorus(detail) {
    for (let i = 0; i < detail; i++) {
        const ring = addElement("torus-ring", {
            transform:
                `rotateY(${i * 180 / detail}deg) rotateX(65deg)`
        });

        ring.style.opacity = "0.85";
    }
}

// Pyramid
function createPyramid() {
    for (let i = 0; i < 4; i++) {
        addElement("pyramid-face", {
            transform:
                `rotateY(${i * 90}deg) translateZ(55px) rotateX(25deg)`
        });
    }

    addElement("part", {
        width: "5px",
        height: "155px",
        left: "128px",
        top: "48px",
        background: "var(--material-light)",
        boxShadow: "0 0 12px var(--material-glow)"
    });
}

// Double helix
function createHelix(detail) {
    const radius = 65;
    const height = 210;

    for (let i = 0; i < detail * 2; i++) {
        const t = i / (detail * 2 - 1);
        const angle = t * Math.PI * 6;

        for (let strand = 0; strand < 2; strand++) {
            const a = angle + strand * Math.PI;

            const x = 130 + Math.cos(a) * radius;
            const y = 25 + t * height;
            const z = Math.sin(a) * radius;

            addElement("helix-bead", {
                left: `${x}px`,
                top: `${y}px`,
                transform: `translateZ(${z}px)`,
                background: strand
                    ? "radial-gradient(circle at 30% 25%,white,var(--material-dark))"
                    : "radial-gradient(circle at 30% 25%,white,var(--material),var(--material-dark))"
            });
        }

        if (i % 2 === 0) {
            const t2 = i / (detail * 2 - 1);
            const a = angle;

            const x1 = 130 + Math.cos(a) * radius;
            const z1 = Math.sin(a) * radius;
            const x2 = 130 + Math.cos(a + Math.PI) * radius;
            const z2 = Math.sin(a + Math.PI) * radius;

            const dx = x2 - x1;
            const dy = z2 - z1;
            const length = Math.sqrt(dx * dx + dy * dy);

            addElement("helix-rung", {
                width: `${length}px`,
                left: `${x1}px`,
                top: `${25 + t2 * height}px`,
                transform: `rotateY(${Math.atan2(dy, dx)}rad)`
            });
        }
    }
}

// 3D spider web
function createWeb(detail) {
    for (let i = 1; i <= detail; i++) {
        const diameter = 200 * i / detail;

        addElement("web-ring", {
            width: `${diameter}px`,
            height: `${diameter}px`,
            left: `${130 - diameter / 2}px`,
            top: `${130 - diameter / 2}px`,
            transform: `rotateX(${i * 2}deg) translateZ(${i * 1.2}px)`
        });
    }

    for (let i = 0; i < detail; i++) {
        addElement("web-spoke", {
            transform:
                `rotateZ(${i * 360 / detail}deg) translateZ(20px)`
        });
    }
}

// Build selected geometry
function buildModel() {
    model.innerHTML = "";

    const detail = Number($("detail").value);
    currentShape = $("shape").value;

    const names = {
        sphere: "WIRE GLOBE",
        cube: "SOLID CUBE",
        cylinder: "CYLINDER",
        torus: "TORUS",
        pyramid: "PYRAMID",
        helix: "DOUBLE HELIX",
        web: "SPIDER WEB"
    };

    $("modelName").textContent = names[currentShape];

    switch (currentShape) {
        case "sphere":
            createSphere(detail);
            break;
        case "cube":
            createCube();
            break;
        case "cylinder":
            createCylinder(detail);
            break;
        case "torus":
            createTorus(detail);
            break;
        case "pyramid":
            createPyramid();
            break;
        case "helix":
            createHelix(detail);
            break;
        case "web":
            createWeb(detail);
            break;
    }

    updateSize();
    applyMaterial();
}

// Size
function updateSize() {
    const size = Number($("size").value);
    model.style.transform = `scale(${size / 100})`;
}

// Animation
function animate() {
    if (!paused && !dragging) {
        ry += speed * 0.35;
        rx += speed * 0.035;
    }

    scene.style.transform =
        `rotateX(${rx}deg) rotateY(${ry}deg)`;

    animationFrame = requestAnimationFrame(animate);
}

// Mouse / touch dragging
viewport.addEventListener("pointerdown", e => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    viewport.setPointerCapture(e.pointerId);
});

viewport.addEventListener("pointermove", e => {
    if (!dragging) return;

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;

    ry += dx * 0.7;
    rx -= dy * 0.7;

    lastX = e.clientX;
    lastY = e.clientY;
});

function stopDragging() {
    dragging = false;
}

viewport.addEventListener("pointerup", stopDragging);
viewport.addEventListener("pointercancel", stopDragging);

// Controls
$("shape").addEventListener("change", buildModel);

$("detail").addEventListener("input", () => {
    $("detailValue").textContent = $("detail").value;
    buildModel();
});

$("size").addEventListener("input", () => {
    $("sizeValue").textContent = $("size").value + "%";
    updateSize();
});

$("speed").addEventListener("input", () => {
    speed = Number($("speed").value);
    $("speedValue").textContent = speed;
});

$("light").addEventListener("input", () => {
    $("lightValue").textContent = $("light").value + "%";
    applyMaterial();
});

$("color").addEventListener("input", applyMaterial);

$("background").addEventListener("input", () => {
    document.body.style.background = $("background").value;
});

$("pauseBtn").addEventListener("click", () => {
    paused = !paused;

    $("pauseBtn").textContent = paused
        ? "▶ Resume"
        : "Ⅱ Pause";
});

$("resetBtn").addEventListener("click", () => {
    rx = -18;
    ry = 0;
    dragging = false;
});

$("solidBtn").addEventListener("click", () => {
    solidMode = true;
    $("solidBtn").classList.add("active");
    $("wireBtn").classList.remove("active");
    applyMaterial();
});

$("wireBtn").addEventListener("click", () => {
    solidMode = false;
    $("wireBtn").classList.add("active");
    $("solidBtn").classList.remove("active");
    applyMaterial();
});

// Start
speed = Number($("speed").value);
buildModel();
animate();
