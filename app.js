// --- FONTS DATABASES (Dynamically loaded from CDN) ---
let HINDI_FONTS = ['Noto Sans Devanagari', 'Yatra One', 'Rozha One', 'Kalam', 'Modak', 'Teko'];
let ENGLISH_FONTS = ['Outfit', 'Poppins', 'Playfair Display', 'Pacifico', 'Inter', 'Roboto'];

// --- STATE MANAGEMENT ---
const state = {
    selectedImageUrl: '',
    selectedImageElement: null,
    generatedImages: [],
    currentSeedBase: Math.floor(Math.random() * 100000),
    imagesPerPage: 4,
    loadedCount: 0,
    searchPrompt: '',
    textAlignment: 'center',
    activeFontTab: 'hindi', // 'hindi' or 'english'
    fontSearchQuery: '',
    loadedFonts: new Set(),
    activeFontFamily: "'Noto Sans Devanagari', sans-serif",
    textX: 540,
    textY: 960,
    textBounds: null,
    maxTextWidth: 918,
    isTextSelected: false,
    resizeCorners: null,
    sideHandles: null
};

// --- DOM ELEMENTS ---
const quoteInput = document.getElementById('quote-input');
const promptInput = document.getElementById('prompt-input');
const btnGenerateAi = document.getElementById('btn-generate-ai');
const aiSpinner = document.getElementById('ai-spinner');
const imageGrid = document.getElementById('image-grid');
const btnLoadMore = document.getElementById('btn-load-more');
const loadMoreSpinner = document.getElementById('load-more-spinner');

// File Upload
const btnBrowseImg = document.getElementById('btn-browse-img');
const fileUpload = document.getElementById('file-upload');

// Auto Style & Modals
const btnMagicStyle = document.getElementById('btn-magic-style');
const modalMagicLayouts = document.getElementById('modal-magic-layouts');
const btnCloseLayouts = document.getElementById('btn-close-layouts');
const btnRefreshLayouts = document.getElementById('btn-refresh-layouts');
const magicLayoutsGrid = document.getElementById('magic-layouts-grid');
const btnOpenFonts = document.getElementById('btn-open-fonts');
const modalFonts = document.getElementById('modal-fonts');
const btnCloseFonts = document.getElementById('btn-close-fonts');
const fontSearch = document.getElementById('font-search');
const tabHindiFonts = document.getElementById('tab-hindi-fonts');
const tabEnglishFonts = document.getElementById('tab-english-fonts');
const fontsPreviewGrid = document.getElementById('fonts-preview-grid');

// Customizer Controls
const fontSelect = document.getElementById('font-select');
const sizeSlider = document.getElementById('size-slider');
const sizeVal = document.getElementById('size-val');
const positionSlider = document.getElementById('position-slider');
const positionVal = document.getElementById('position-val');
const overlaySlider = document.getElementById('overlay-slider');
const overlayVal = document.getElementById('overlay-val');
const shadowColorPicker = document.getElementById('shadow-color-picker');
const shadowColorVal = document.getElementById('shadow-color-val');
const shadowOpacitySlider = document.getElementById('shadow-opacity-slider');
const shadowOpacityVal = document.getElementById('shadow-opacity-val');
const shadowBlurSlider = document.getElementById('shadow-blur-slider');
const shadowBlurVal = document.getElementById('shadow-blur-val');
const shadowOffsetXSlider = document.getElementById('shadow-offset-x');
const shadowOffsetXVal = document.getElementById('shadow-offset-x-val');
const shadowOffsetYSlider = document.getElementById('shadow-offset-y');
const shadowOffsetYVal = document.getElementById('shadow-offset-y-val');
const alignButtons = document.querySelectorAll('#align-group .btn-toggle');

// Canvas
const canvas = document.getElementById('preview-canvas');
const ctx = canvas.getContext('2d');

// Download & Modal
const btnDownload8k = document.getElementById('btn-download-8k');
const downloadSpinner = document.getElementById('download-spinner');
const modalProcessing = document.getElementById('modal-processing');

// Curated default background images (High Resolution BMW M5 Photos)
const CURATED_BACKGROUNDS = [
    {
        name: "BMW M5 Dark Front Angle",
        url: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=95&w=4320&auto=format&fit=crop"
    },
    {
        name: "BMW M5 Competition Rear View",
        url: "https://images.unsplash.com/photo-1616422285623-13ff0162193c?q=95&w=4320&auto=format&fit=crop"
    },
    {
        name: "BMW M5 CS Headlight Close-up",
        url: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?q=95&w=4320&auto=format&fit=crop"
    },
    {
        name: "BMW M5 Studio Front Profile",
        url: "https://images.unsplash.com/photo-1607853202273-797f1c22a38e?q=95&w=4320&auto=format&fit=crop"
    },
    {
        name: "BMW M4/M5 Shadowy Forest Drive",
        url: "https://images.unsplash.com/photo-1555215695-3004980ad54e?q=95&w=4320&auto=format&fit=crop"
    },
    {
        name: "Classic BMW M5 Sunset Glow",
        url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?q=95&w=4320&auto=format&fit=crop"
    }
];

// --- INITIALIZATION ---
window.addEventListener('DOMContentLoaded', () => {
    // Load saved theme preference
    const themeCheckbox = document.getElementById('theme-checkbox');
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        if (themeCheckbox) {
            themeCheckbox.checked = true;
        }
    } else {
        document.body.classList.remove('light-theme');
        if (themeCheckbox) {
            themeCheckbox.checked = false;
        }
    }

    setupCanvas();
    loadCuratedBackgrounds();
    setupEventListeners();
    populateQuickFontSelect();
    loadGoogleFontsDatabase();
    
    document.fonts.ready.then(() => {
        drawCanvasPreview();
    });
});

async function loadGoogleFontsDatabase() {
    // 1. Try to fetch directly from fast, CORS-enabled jsDelivr CDNs for all free fonts
    try {
        console.log("Fetching all available free fonts from live CDN...");
        const [hindiRes, englishRes] = await Promise.all([
            fetch('https://cdn.jsdelivr.net/gh/hasinhayder/google-fonts/subsets/devanagari/fonts.json'),
            fetch('https://cdn.jsdelivr.net/gh/hasinhayder/google-fonts/subsets/latin/fonts.json')
        ]);
        
        if (hindiRes.ok && englishRes.ok) {
            const hindiData = await hindiRes.json();
            const englishData = await englishRes.json();
            
            if (hindiData.fonts && hindiData.fonts.length > 0) {
                HINDI_FONTS = hindiData.fonts;
            }
            if (englishData.fonts && englishData.fonts.length > 0) {
                ENGLISH_FONTS = englishData.fonts;
            }
            console.log(`Successfully loaded ${HINDI_FONTS.length} Hindi fonts and ${ENGLISH_FONTS.length} English fonts dynamically from live CDN!`);
            return; // Successful fetch from CDN, we can exit
        }
    } catch (cdnErr) {
        console.warn("Failed to load fonts from CDN, trying backend proxy:", cdnErr);
    }

    // 2. Fallback to python server proxy `/api/fonts` if running on http
    try {
        if (window.location.protocol.startsWith('http')) {
            const response = await fetch('/api/fonts');
            if (response.ok) {
                const data = await response.json();
                if (data.hindi && data.hindi.length > 0) {
                    HINDI_FONTS = data.hindi;
                }
                if (data.english && data.english.length > 0) {
                    ENGLISH_FONTS = data.english;
                }
                console.log(`Successfully loaded ${HINDI_FONTS.length} Hindi fonts and ${ENGLISH_FONTS.length} English fonts dynamically from backend proxy!`);
            }
        }
    } catch (e) {
        console.error("Failed to load dynamic fonts database, using local fallback:", e);
    }
}

function setupCanvas() {
    canvas.width = 1080;
    canvas.height = 1920;
}

// Populate the quick font dropdown with a curated subset of popular fonts
function populateQuickFontSelect() {
    fontSelect.innerHTML = `
        <option value="'Noto Sans Devanagari', sans-serif" selected>Noto Sans Devanagari (Default)</option>
        <option value="'Yatra One', cursive">Yatra One (Calligraphy)</option>
        <option value="'Rozha One', serif">Rozha One (Serif Bold)</option>
        <option value="'Poppins', sans-serif">Poppins (Modern Sans)</option>
        <option value="'Kalam', cursive">Kalam (Handwriting)</option>
        <option value="'Modak', cursive">Modak (Heavy Cartoon)</option>
        <option value="'Teko', sans-serif">Teko (Tall Headline)</option>
        <option value="'Playfair Display', serif">Playfair Display (English Serif)</option>
        <option value="'Pacifico', cursive">Pacifico (English Script)</option>
    `;
}

// Load default background images
function loadCuratedBackgrounds() {
    imageGrid.innerHTML = '';
    CURATED_BACKGROUNDS.forEach((imgObj, index) => {
        createImageCard(imgObj.url, `Curated Background ${index + 1}`, index === 0);
    });
    
    selectBackgroundImage(CURATED_BACKGROUNDS[0].url);
}

// Create gallery image card
function createImageCard(url, altText, isSelected = false) {
    const card = document.createElement('div');
    card.className = `gallery-card ${isSelected ? 'selected' : ''}`;
    
    const loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'img-loading-overlay';
    loadingOverlay.innerHTML = '<i class="fa-solid fa-spinner spinner-icon"></i>';
    card.appendChild(loadingOverlay);
    
    const img = document.createElement('img');
    img.alt = altText;
    
    img.crossOrigin = 'anonymous';
    img.src = url;
    
    img.onload = () => {
        loadingOverlay.classList.add('hidden');
    };
    
    img.onerror = () => {
        loadingOverlay.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="color: #ef4444;"></i>';
    };
    
    card.appendChild(img);
    
    card.addEventListener('click', () => {
        document.querySelectorAll('.gallery-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectBackgroundImage(url);
    });
    
    imageGrid.appendChild(card);
}

// Select background image and draw it on canvas
function selectBackgroundImage(url) {
    state.selectedImageUrl = url;
    
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    
    img.onload = () => {
        state.selectedImageElement = img;
        drawCanvasPreview();
    };
    
    img.onerror = () => {
        console.error("Failed to load background image:", url);
    };
}

// --- EVENT LISTENERS SETUP ---
function setupEventListeners() {
    // Quote Input
    quoteInput.addEventListener('input', drawCanvasPreview);
    
    // File Browse Handler
    btnBrowseImg.addEventListener('click', () => fileUpload.click());
    fileUpload.addEventListener('change', handleFileUpload);
    
    // Theme Toggle Handler
    const themeCheckbox = document.getElementById('theme-checkbox');
    if (themeCheckbox) {
        themeCheckbox.addEventListener('change', () => {
            if (themeCheckbox.checked) {
                document.body.classList.add('light-theme');
                localStorage.setItem('theme', 'light');
            } else {
                document.body.classList.remove('light-theme');
                localStorage.setItem('theme', 'dark');
            }
        });
    }

    // Drag-to-Move Text Canvas Event Listeners
    canvas.addEventListener('mousedown', startDrag);
    canvas.addEventListener('mousemove', drag);
    window.addEventListener('mouseup', endDrag);

    canvas.addEventListener('touchstart', startDrag, { passive: false });
    canvas.addEventListener('touchmove', drag, { passive: false });
    window.addEventListener('touchend', endDrag);

    // Pexels Search Actions
    btnGenerateAi.addEventListener('click', () => {
        const query = promptInput.value.trim();
        if (query) {
            generateAiImages(query, true);
        }
    });
    
    promptInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const query = promptInput.value.trim();
            if (query) {
                generateAiImages(query, true);
            }
        }
    });

    // Load More action
    btnLoadMore.addEventListener('click', () => {
        if (state.searchPrompt) {
            generateAiImages(state.searchPrompt, false);
        }
    });


    // Customizer Controls
    fontSelect.addEventListener('change', (e) => {
        state.activeFontFamily = e.target.value;
        drawCanvasPreview();
    });
    
    sizeSlider.addEventListener('input', (e) => {
        sizeVal.textContent = `${e.target.value}px`;
        drawCanvasPreview();
    });
    
    positionSlider.addEventListener('input', (e) => {
        positionVal.textContent = `${e.target.value}%`;
        state.textY = canvas.height * (parseInt(e.target.value) / 100);
        drawCanvasPreview();
    });
    
    overlaySlider.addEventListener('input', (e) => {
        overlayVal.textContent = `${e.target.value}%`;
        drawCanvasPreview();
    });
    
    if (shadowColorPicker) {
        shadowColorPicker.addEventListener('input', (e) => {
            shadowColorVal.textContent = e.target.value.toUpperCase();
            drawCanvasPreview();
        });
    }
    if (shadowOpacitySlider) {
        shadowOpacitySlider.addEventListener('input', (e) => {
            shadowOpacityVal.textContent = `${e.target.value}%`;
            drawCanvasPreview();
        });
    }
    if (shadowBlurSlider) {
        shadowBlurSlider.addEventListener('input', (e) => {
            shadowBlurVal.textContent = `${e.target.value}px`;
            drawCanvasPreview();
        });
    }
    if (shadowOffsetXSlider) {
        shadowOffsetXSlider.addEventListener('input', (e) => {
            shadowOffsetXVal.textContent = `${e.target.value}px`;
            drawCanvasPreview();
        });
    }
    if (shadowOffsetYSlider) {
        shadowOffsetYSlider.addEventListener('input', (e) => {
            shadowOffsetYVal.textContent = `${e.target.value}px`;
            drawCanvasPreview();
        });
    }

    // Alignment Toggle buttons
    alignButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            alignButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.textAlignment = btn.getAttribute('data-value');
            
            // Snap textX to standard positions
            if (state.textAlignment === 'left') {
                state.textX = canvas.width * 0.085;
            } else if (state.textAlignment === 'right') {
                state.textX = canvas.width * 0.915;
            } else {
                state.textX = canvas.width / 2;
            }
            drawCanvasPreview();
        });
    });

    // Auto Stylist
    btnMagicStyle.addEventListener('click', openLayoutsModal);
    if (btnCloseLayouts) {
        btnCloseLayouts.addEventListener('click', closeLayoutsModal);
    }
    if (btnRefreshLayouts) {
        btnRefreshLayouts.addEventListener('click', () => renderLayoutsGrid());
    }

    // Font Modal Controls
    btnOpenFonts.addEventListener('click', openFontsModal);
    btnCloseFonts.addEventListener('click', closeFontsModal);
    fontSearch.addEventListener('input', handleFontSearch);
    tabHindiFonts.addEventListener('click', () => switchFontTab('hindi'));
    tabEnglishFonts.addEventListener('click', () => switchFontTab('english'));

    // Download Button
    btnDownload8k.addEventListener('click', handleDownload8K);
}

// --- FILE UPLOAD PROCESSING ---
function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
        const dataUrl = event.target.result;
        // Append user uploaded image as a card in the grid
        createImageCard(dataUrl, "Uploaded Image", true);
        
        // Remove selection from previous gallery cards
        document.querySelectorAll('.gallery-card').forEach(c => {
            if (c.querySelector('img').src !== dataUrl) {
                c.classList.remove('selected');
            }
        });
        
        selectBackgroundImage(dataUrl);
    };
    reader.readAsDataURL(file);
}



// --- SURPRISE ME LAYOUTS MODAL CONTROLLERS ---
function openLayoutsModal() {
    if (modalMagicLayouts) {
        modalMagicLayouts.classList.remove('hidden');
        renderLayoutsGrid();
    }
}

function closeLayoutsModal() {
    if (modalMagicLayouts) {
        modalMagicLayouts.classList.add('hidden');
    }
}

function generateLayoutPresets(count = 9) {
    const text = quoteInput.value.trim() || 'तजुर्बा खामोशी';
    const isHindi = /[\u0900-\u097F]/.test(text);
    const fontPool = isHindi ? HINDI_FONTS : ENGLISH_FONTS;
    
    const presets = [];
    const alignments = ['left', 'center', 'right'];
    
    for (let i = 0; i < count; i++) {
        const fontName = fontPool[Math.floor(Math.random() * fontPool.length)];
        const fontSize = Math.floor(Math.random() * (75 - 40 + 1)) + 40; // 40px to 75px
        const positionPercent = Math.floor(Math.random() * (75 - 28 + 1)) + 28; // 28% to 75%
        const overlayOpacity = Math.floor(Math.random() * (68 - 32 + 1)) + 32; // 32% to 68%
        const shadowSoftness = Math.floor(Math.random() * (24 - 8 + 1)) + 8; // 8px to 24px
        const shadowColorHex = '#000000';
        const shadowOpacityPercent = Math.floor(Math.random() * (95 - 65 + 1)) + 65; // 65% to 95%
        const shadowOffsetX = Math.floor(Math.random() * (8 - (-8) + 1)) - 8; // -8 to 8
        const shadowOffsetY = Math.floor(Math.random() * (12 - 2 + 1)) + 2; // 2 to 12
        const textAlignment = alignments[Math.floor(Math.random() * alignments.length)];
        const maxTextWidth = Math.floor(Math.random() * (960 - 650 + 1)) + 650;
        
        presets.push({
            fontFamilyName: fontName,
            fontFamily: `'${fontName}', sans-serif`,
            fontSize,
            positionPercent,
            overlayOpacity: overlayOpacity / 100,
            shadowSoftness,
            shadowColorHex,
            shadowOpacityPercent,
            shadowOffsetX,
            shadowOffsetY,
            textAlignment,
            maxTextWidth
        });
    }
    return presets;
}

function renderLayoutsGrid() {
    if (!magicLayoutsGrid) return;
    
    magicLayoutsGrid.innerHTML = '';
    
    const quoteText = quoteInput.value.trim() || 'तजुर्बा खामोशी';
    const presets = generateLayoutPresets(9);
    
    presets.forEach(preset => {
        loadWebFont(preset.fontFamilyName, quoteText);
    });
    
    const cardsInfo = [];
    
    presets.forEach((preset, index) => {
        const card = document.createElement('div');
        card.className = 'layout-preset-card';
        
        const canvasWrapper = document.createElement('div');
        canvasWrapper.className = 'layout-preset-canvas-wrapper';
        
        const previewCanvas = document.createElement('canvas');
        previewCanvas.width = 180;
        previewCanvas.height = 320;
        
        canvasWrapper.appendChild(previewCanvas);
        card.appendChild(canvasWrapper);
        
        const footer = document.createElement('div');
        footer.className = 'layout-preset-footer';
        
        const title = document.createElement('div');
        title.className = 'layout-preset-title';
        title.textContent = `Design ${index + 1}`;
        
        const subtitle = document.createElement('div');
        subtitle.className = 'layout-preset-subtitle';
        subtitle.textContent = preset.fontFamilyName;
        
        footer.appendChild(title);
        footer.appendChild(subtitle);
        card.appendChild(footer);
        
        card.addEventListener('click', () => {
            applyLayoutPreset(preset);
            closeLayoutsModal();
        });
        
        magicLayoutsGrid.appendChild(card);
        
        cardsInfo.push({
            canvas: previewCanvas,
            ctx: previewCanvas.getContext('2d'),
            preset: preset
        });
    });
    
    document.fonts.ready.then(() => {
        cardsInfo.forEach(info => {
            drawCanvasPreview(info.canvas, info.ctx, 180, 320, info.preset);
        });
    });
}

function applyLayoutPreset(preset) {
    if (!preset) return;
    
    const fontName = preset.fontFamilyName;
    let fontOptExists = false;
    for (let i = 0; i < fontSelect.options.length; i++) {
        if (fontSelect.options[i].text.includes(fontName)) {
            fontSelect.selectedIndex = i;
            fontOptExists = true;
            break;
        }
    }
    if (!fontOptExists) {
        const opt = document.createElement('option');
        opt.value = preset.fontFamily;
        opt.text = fontName;
        fontSelect.add(opt);
        fontSelect.value = opt.value;
    }
    
    state.activeFontFamily = preset.fontFamily;
    state.textAlignment = preset.textAlignment;
    state.maxTextWidth = preset.maxTextWidth;
    
    sizeSlider.value = preset.fontSize;
    sizeVal.textContent = `${preset.fontSize}px`;
    
    positionSlider.value = preset.positionPercent;
    positionVal.textContent = `${preset.positionPercent}%`;
    state.textY = canvas.height * (preset.positionPercent / 100);
    
    const overlayPercent = Math.round(preset.overlayOpacity * 100);
    overlaySlider.value = overlayPercent;
    overlayVal.textContent = `${overlayPercent}%`;
    
    // Apply custom shadow settings
    shadowColorPicker.value = preset.shadowColorHex || '#000000';
    shadowColorVal.textContent = (preset.shadowColorHex || '#000000').toUpperCase();
    
    shadowOpacitySlider.value = preset.shadowOpacityPercent !== undefined ? preset.shadowOpacityPercent : 85;
    shadowOpacityVal.textContent = `${shadowOpacitySlider.value}%`;
    
    shadowBlurSlider.value = preset.shadowSoftness;
    shadowBlurVal.textContent = `${preset.shadowSoftness}px`;
    
    shadowOffsetXSlider.value = preset.shadowOffsetX !== undefined ? preset.shadowOffsetX : 0;
    shadowOffsetXVal.textContent = `${shadowOffsetXSlider.value}px`;
    
    shadowOffsetYSlider.value = preset.shadowOffsetY !== undefined ? preset.shadowOffsetY : 4;
    shadowOffsetYVal.textContent = `${shadowOffsetYSlider.value}px`;
    
    alignButtons.forEach(btn => {
        if (btn.getAttribute('data-value') === preset.textAlignment) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    if (state.textAlignment === 'left') {
        state.textX = canvas.width * 0.085;
    } else if (state.textAlignment === 'right') {
        state.textX = canvas.width * 0.915;
    } else {
        state.textX = canvas.width / 2;
    }
    
    drawCanvasPreview();
}

// Helper to inject Google Font stylesheet on demand
function loadWebFont(family, textSubset = '') {
    const key = `${family}_${textSubset}`;
    if (state.loadedFonts.has(key)) return;
    
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    
    // If textSubset is provided, download ONLY the characters needed (highly optimized!)
    let url = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}&display=swap`;
    if (textSubset) {
        const cleanSubset = encodeURIComponent(Array.from(new Set(textSubset)).join(''));
        url = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}&text=${cleanSubset}&display=swap`;
    }
    
    link.href = url;
    document.head.appendChild(link);
    state.loadedFonts.add(key);
}

// --- FONTS MODAL CONTROLLER & LAZY PREVIEW ---
function openFontsModal() {
    modalFonts.classList.remove('hidden');
    // Detect query language and auto-switch to correct tab
    const text = quoteInput.value.trim();
    const isHindi = /[\u0900-\u097F]/.test(text);
    switchFontTab(isHindi ? 'hindi' : 'english');
}

function closeFontsModal() {
    modalFonts.classList.add('hidden');
}

function switchFontTab(tabName) {
    state.activeFontTab = tabName;
    if (tabName === 'hindi') {
        tabHindiFonts.classList.add('active');
        tabEnglishFonts.classList.remove('active');
    } else {
        tabHindiFonts.classList.remove('active');
        tabEnglishFonts.classList.add('active');
    }
    renderFontsGrid();
}

function handleFontSearch() {
    state.fontSearchQuery = fontSearch.value.trim().toLowerCase();
    renderFontsGrid();
}

// Render the modal grid of fonts with live active quote previews
function renderFontsGrid() {
    fontsPreviewGrid.innerHTML = '';
    const quote = quoteInput.value.trim() || 'तजुर्बा खामोशी';
    
    const fontList = state.activeFontTab === 'hindi' ? HINDI_FONTS : ENGLISH_FONTS;
    
    // Filter list based on search query
    const filteredFonts = fontList.filter(f => f.toLowerCase().includes(state.fontSearchQuery));
    
    // Intersection Observer to lazy load the fonts ONLY as the card scrolls into view!
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const card = entry.target;
                const fontName = card.getAttribute('data-font');
                
                // Inject the font stylesheet link with subset optimizations
                loadWebFont(fontName, quote);
                
                // Apply the style to the card preview text
                const textEl = card.querySelector('.font-preview-text');
                textEl.style.fontFamily = `'${fontName}', sans-serif`;
                
                // Unobserve card once loaded
                observer.unobserve(card);
            }
        });
    }, { root: fontsPreviewGrid, threshold: 0.1 });
    
    filteredFonts.forEach(font => {
        const card = document.createElement('div');
        card.className = 'font-preview-card';
        card.setAttribute('data-font', font);
        
        // Highlight active font
        if (state.activeFontFamily.includes(font)) {
            card.classList.add('active-font');
        }
        
        // Preview text
        const textEl = document.createElement('div');
        textEl.className = 'font-preview-text';
        textEl.textContent = quote;
        // Set generic fallback first
        textEl.style.fontFamily = 'sans-serif';
        
        // Font Name footer
        const footerEl = document.createElement('div');
        footerEl.className = 'font-preview-name';
        footerEl.textContent = font;
        
        card.appendChild(textEl);
        card.appendChild(footerEl);
        
        // Click action
        card.addEventListener('click', () => {
            selectFontFromModal(font);
        });
        
        fontsPreviewGrid.appendChild(card);
        observer.observe(card);
    });
    
    if (filteredFonts.length === 0) {
        fontsPreviewGrid.innerHTML = '<div style="grid-column: span 3; text-align: center; padding: 2rem; color: var(--text-muted);">No fonts found. Try another search.</div>';
    }
}

function selectFontFromModal(font) {
    const quote = quoteInput.value.trim();
    loadWebFont(font, quote);
    
    state.activeFontFamily = `'${font}', sans-serif`;
    
    // Select it in our dropdown
    let fontOptExists = false;
    for (let i = 0; i < fontSelect.options.length; i++) {
        if (fontSelect.options[i].text.includes(font)) {
            fontSelect.selectedIndex = i;
            fontOptExists = true;
            break;
        }
    }
    
    if (!fontOptExists) {
        const opt = document.createElement('option');
        opt.value = `'${font}', sans-serif`;
        opt.text = font;
        fontSelect.add(opt);
        fontSelect.value = opt.value;
    }
    
    drawCanvasPreview();
    closeFontsModal();
}

// --- IMAGE SEARCH FROM PEXELS API ---
async function generateAiImages(prompt, clearGrid = true) {
    state.searchPrompt = prompt;
    
    if (clearGrid) {
        state.loadedCount = 0;
        imageGrid.innerHTML = '';
        btnGenerateAi.disabled = true;
        aiSpinner.classList.remove('hidden');
    } else {
        btnLoadMore.disabled = true;
        loadMoreSpinner.classList.remove('hidden');
    }
    
    const perPage = 12;
    const pageNum = Math.floor(state.loadedCount / perPage) + 1;
    
    try {
        const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(prompt)}&per_page=${perPage}&page=${pageNum}`;
        const response = await fetch(url, {
            headers: {
                'Authorization': 'F5GY5xTk5YuS3NslDKxmhW94LAL51xpts7av26v3BE6mHFvCB5H5KQCn'
            }
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const results = data.photos || [];
        const images = results.map(item => {
            const src = item.src || {};
            return {
                id: item.id || '',
                thumb: src.portrait || src.medium || '',
                full: src.original || src.large || ''
            };
        });
        
        if (images.length === 0 && clearGrid) {
            imageGrid.innerHTML = '<div style="grid-column: span 3; text-align: center; padding: 2rem; color: var(--text-muted);">No images found on Pexels. Try other keywords.</div>';
            btnLoadMore.classList.add('hidden');
        } else {
            images.forEach((imgObj, index) => {
                const isFirst = clearGrid && index === 0;
                createImageCard(imgObj.thumb, `Pexels Photo ${imgObj.id}`, isFirst);
                if (isFirst) {
                    selectBackgroundImage(imgObj.full);
                }
            });
            
            state.loadedCount += images.length;
            if (images.length < perPage) {
                btnLoadMore.classList.add('hidden');
            } else {
                btnLoadMore.classList.remove('hidden');
            }
        }
    } catch (e) {
        console.error("Pexels search failed:", e);
        if (clearGrid) {
            imageGrid.innerHTML = `<div style="grid-column: span 3; text-align: center; padding: 2rem; color: #ef4444;">Search failed: ${e.message}. Please check your internet connection and Pexels API key.</div>`;
        }
    } finally {
        btnGenerateAi.disabled = false;
        aiSpinner.classList.add('hidden');
        btnLoadMore.disabled = false;
        loadMoreSpinner.classList.add('hidden');
    }
}


// --- RENDER TEXT OVERLAY & CANVAS DRAW ---
function drawCanvasPreview(customCanvas = null, customCtx = null, targetWidth = 1080, targetHeight = 1920, preset = null) {
    const activeCanvas = customCanvas || canvas;
    const activeCtx = customCtx || ctx;
    
    activeCtx.clearRect(0, 0, targetWidth, targetHeight);
    
    // 1. Draw Background Image
    if (state.selectedImageElement) {
        const img = state.selectedImageElement;
        const imgRatio = img.width / img.height;
        const canvasRatio = targetWidth / targetHeight;
        
        let sx, sy, sWidth, sHeight;
        
        if (imgRatio > canvasRatio) {
            sHeight = img.height;
            sWidth = img.height * canvasRatio;
            sx = (img.width - sWidth) / 2;
            sy = 0;
        } else {
            sWidth = img.width;
            sHeight = img.width / canvasRatio;
            sx = 0;
            sy = (img.height - sHeight) / 2;
        }
        
        activeCtx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);
    } else {
        const fallbackGrad = activeCtx.createRadialGradient(
            targetWidth/2, targetHeight/2, 50, 
            targetWidth/2, targetHeight/2, targetWidth
        );
        fallbackGrad.addColorStop(0, '#1c1917');
        fallbackGrad.addColorStop(1, '#0c0a09');
        activeCtx.fillStyle = fallbackGrad;
        activeCtx.fillRect(0, 0, targetWidth, targetHeight);
    }
    
    // 2. Draw Dark Overlay
    const overlayOpacity = preset ? preset.overlayOpacity : (parseInt(overlaySlider.value) / 100);
    activeCtx.fillStyle = `rgba(0, 0, 0, ${overlayOpacity})`;
    activeCtx.fillRect(0, 0, targetWidth, targetHeight);
    
    // 3. Draw Typography
    const rawQuote = quoteInput.value.trim();
    if (!rawQuote) return;
    
    const scaleFactor = targetWidth / 1080;
    const baseFontSize = (preset ? preset.fontSize : parseInt(sizeSlider.value)) * scaleFactor;
    // Resolve shadow parameters
    let shadowBlur, shadowColorHex, shadowOpacityPercent, shadowOffsetXVal, shadowOffsetYVal;
    
    if (preset) {
        shadowBlur = preset.shadowSoftness;
        shadowColorHex = preset.shadowColorHex || '#000000';
        shadowOpacityPercent = preset.shadowOpacityPercent !== undefined ? preset.shadowOpacityPercent : 85;
        shadowOffsetXVal = preset.shadowOffsetX !== undefined ? preset.shadowOffsetX : 0;
        shadowOffsetYVal = preset.shadowOffsetY !== undefined ? preset.shadowOffsetY : 4;
    } else {
        shadowBlur = parseInt(shadowBlurSlider.value);
        shadowColorHex = shadowColorPicker.value;
        shadowOpacityPercent = parseInt(shadowOpacitySlider.value);
        shadowOffsetXVal = parseInt(shadowOffsetXSlider.value);
        shadowOffsetYVal = parseInt(shadowOffsetYSlider.value);
    }
    
    const shadowBlurScaled = shadowBlur * scaleFactor;
    const shadowOffsetXScaled = shadowOffsetXVal * scaleFactor;
    const shadowOffsetYScaled = shadowOffsetYVal * scaleFactor;
    
    // Convert hex color to rgba with opacity
    const hex = shadowColorHex.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const shadowColorRgba = `rgba(${r}, ${g}, ${b}, ${shadowOpacityPercent / 100})`;
    
    const selectedFont = preset ? preset.fontFamily : state.activeFontFamily;
    const textAlignment = preset ? preset.textAlignment : state.textAlignment;
    
    activeCtx.font = `bold ${baseFontSize}px ${selectedFont}`;
    activeCtx.fillStyle = '#ffffff';
    activeCtx.textAlign = textAlignment;
    activeCtx.textBaseline = 'middle';
    
    if (shadowBlurScaled > 0 || Math.abs(shadowOffsetXScaled) > 0 || Math.abs(shadowOffsetYScaled) > 0) {
        activeCtx.shadowColor = shadowColorRgba;
        activeCtx.shadowBlur = shadowBlurScaled;
        activeCtx.shadowOffsetX = shadowOffsetXScaled;
        activeCtx.shadowOffsetY = shadowOffsetYScaled;
    } else {
        activeCtx.shadowColor = 'transparent';
        activeCtx.shadowBlur = 0;
        activeCtx.shadowOffsetX = 0;
        activeCtx.shadowOffsetY = 0;
    }
    
    const maxTextWidth = (preset ? preset.maxTextWidth : state.maxTextWidth) * scaleFactor;
    const lines = wrapText(activeCtx, rawQuote, maxTextWidth);
    
    const lineSpacing = baseFontSize * 1.5;
    const totalTextHeight = (lines.length - 1) * lineSpacing;
    
    let targetY;
    if (preset) {
        targetY = 1920 * (preset.positionPercent / 100);
    } else {
        targetY = state.textY;
    }
    const centerY = targetY * scaleFactor;
    
    let targetX;
    if (preset) {
        if (textAlignment === 'left') {
            targetX = 1080 * 0.085;
        } else if (textAlignment === 'right') {
            targetX = 1080 * 0.915;
        } else {
            targetX = 1080 / 2;
        }
    } else {
        targetX = state.textX;
    }
    const xPos = targetX * scaleFactor;
    
    let startY = centerY - (totalTextHeight / 2);
    
    lines.forEach((line) => {
        activeCtx.fillText(line, xPos, startY);
        startY += lineSpacing;
    });
    
    activeCtx.shadowColor = 'transparent';
    activeCtx.shadowBlur = 0;
    
    // Store text bounds for dragging (only for the active preview canvas)
    if (!customCanvas) {
        const textHeightTotal = (lines.length - 1) * lineSpacing + baseFontSize;
        const startYPos = centerY - (baseFontSize / 2) - ((lines.length - 1) * lineSpacing / 2);
        
        let minXPos, maxXPos;
        if (state.textAlignment === 'left') {
            minXPos = xPos;
            maxXPos = xPos + maxTextWidth;
        } else if (state.textAlignment === 'right') {
            minXPos = xPos - maxTextWidth;
            maxXPos = xPos;
        } else { // center
            minXPos = xPos - maxTextWidth / 2;
            maxXPos = xPos + maxTextWidth / 2;
        }
        
        state.textBounds = {
            minX: minXPos,
            maxX: maxXPos,
            minY: startYPos,
            maxY: startYPos + textHeightTotal
        };
        
        // Draw dotted outline and resize handles ONLY if the text is selected!
        if (state.isTextSelected) {
            const pad = 12; // padding around text bounds
            const outlineX = state.textBounds.minX - pad;
            const outlineY = state.textBounds.minY - pad;
            const outlineW = (state.textBounds.maxX - state.textBounds.minX) + 2 * pad;
            const outlineH = (state.textBounds.maxY - state.textBounds.minY) + 2 * pad;
            
            // Draw Dashed Selection Box
            activeCtx.strokeStyle = 'rgba(245, 158, 11, 0.65)'; // Amber border
            activeCtx.lineWidth = 1.5;
            activeCtx.setLineDash([4, 4]); // Dashed line
            activeCtx.strokeRect(outlineX, outlineY, outlineW, outlineH);
            activeCtx.setLineDash([]); // Reset line dash
            
            // Corner handles (circles for size resizing)
            const corners = [
                { x: outlineX, y: outlineY, cursor: 'nwse-resize' }, // Top-Left
                { x: outlineX + outlineW, y: outlineY, cursor: 'nesw-resize' }, // Top-Right
                { x: outlineX, y: outlineY + outlineH, cursor: 'nesw-resize' }, // Bottom-Left
                { x: outlineX + outlineW, y: outlineY + outlineH, cursor: 'nwse-resize' } // Bottom-Right
            ];
            
            activeCtx.fillStyle = '#f59e0b';
            activeCtx.strokeStyle = '#ffffff';
            activeCtx.lineWidth = 1.5;
            corners.forEach(corner => {
                activeCtx.beginPath();
                activeCtx.arc(corner.x, corner.y, 6, 0, 2 * Math.PI);
                activeCtx.fill();
                activeCtx.stroke();
            });
            state.resizeCorners = corners;
            
            // Side handles (vertical pills for wrapping width resizing)
            const sides = [
                { x: outlineX, y: outlineY + outlineH / 2, cursor: 'ew-resize', type: 'left' },
                { x: outlineX + outlineW, y: outlineY + outlineH / 2, cursor: 'ew-resize', type: 'right' }
            ];
            
            activeCtx.fillStyle = '#ffffff';
            activeCtx.strokeStyle = '#f59e0b';
            activeCtx.lineWidth = 1.5;
            sides.forEach(side => {
                activeCtx.beginPath();
                if (activeCtx.roundRect) {
                    activeCtx.roundRect(side.x - 3, side.y - 8, 6, 16, 3);
                } else {
                    activeCtx.rect(side.x - 3, side.y - 8, 6, 16);
                }
                activeCtx.fill();
                activeCtx.stroke();
            });
            state.sideHandles = sides;
            
        } else {
            state.resizeCorners = null;
            state.sideHandles = null;
        }
    }
}

function wrapText(context, text, maxWidth) {
    const paragraphs = text.split('\n');
    let allLines = [];
    
    paragraphs.forEach(paragraph => {
        const words = paragraph.split(' ');
        let currentLine = '';
        
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const testLine = currentLine ? currentLine + ' ' + word : word;
            const metrics = context.measureText(testLine);
            
            if (metrics.width > maxWidth && i > 0) {
                allLines.push(currentLine);
                currentLine = word;
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) {
            allLines.push(currentLine);
        }
    });
    
    return allLines;
}

// --- 8K HIGH RESOLUTION EXPORT HANDLING ---
function handleDownload8K() {
    btnDownload8k.disabled = true;
    downloadSpinner.classList.remove('hidden');
    
    modalProcessing.classList.remove('hidden');
    updateModalStep(1, 'active');
    updateModalStep(2, 'pending');
    updateModalStep(3, 'pending');
    updateModalStep(4, 'pending');
    
    const exportWidth = 4320;
    const exportHeight = 7680;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = exportWidth;
    exportCanvas.height = exportHeight;
    const exportCtx = exportCanvas.getContext('2d');
    
    setTimeout(() => {
        updateModalStep(1, 'completed');
        updateModalStep(2, 'active');
        
        setTimeout(() => {
            updateModalStep(2, 'completed');
            updateModalStep(3, 'active');
            
            drawCanvasPreview(exportCanvas, exportCtx, exportWidth, exportHeight);
            
            setTimeout(() => {
                updateModalStep(3, 'completed');
                updateModalStep(4, 'active');
                
                setTimeout(() => {
                    exportCanvas.toBlob((blob) => {
                        if (blob) {
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `tashveer_ai_quote_${Date.now()}.png`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                        }
                        
                        updateModalStep(4, 'completed');
                        setTimeout(() => {
                            modalProcessing.classList.add('hidden');
                            btnDownload8k.disabled = false;
                            downloadSpinner.classList.add('hidden');
                        }, 500);
                    }, 'image/png');
                }, 1000);
            }, 800);
        }, 800);
    }, 1000);
}

function updateModalStep(stepNumber, status) {
    const stepEl = document.getElementById(`pstep-${stepNumber}`);
    if (!stepEl) return;
    
    stepEl.classList.remove('active', 'completed');
    
    if (status === 'active') {
        stepEl.classList.add('active');
    } else if (status === 'completed') {
        stepEl.classList.add('completed');
    }
}



// --- DRAG AND RESIZE TEXT CONTROLLERS ---
let isDragging = false;
let isResizing = false;
let isWrapping = false;

let startDragX = 0;
let startDragY = 0;
let startResizeX = 0;
let startResizeY = 0;
let startFontSize = 52;

let startWrapX = 0;
let startMaxTextWidth = 918;
let activeSideHandle = null;

function startDrag(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const clickX = (clientX - rect.left) * (canvas.width / rect.width);
    const clickY = (clientY - rect.top) * (canvas.height / rect.height);
    
    // 1. Check click on side handles (for box stretching)
    if (state.sideHandles && state.isTextSelected) {
        for (let side of state.sideHandles) {
            const dist = Math.hypot(clickX - side.x, clickY - side.y);
            if (dist <= 12) {
                isWrapping = true;
                activeSideHandle = side;
                startWrapX = clickX;
                startMaxTextWidth = state.maxTextWidth;
                canvas.style.cursor = 'ew-resize';
                if (e.cancelable) e.preventDefault();
                return;
            }
        }
    }
    
    // 2. Check click on any of the 4 corner handles (for proportional resizing)
    if (state.resizeCorners && state.isTextSelected) {
        for (let corner of state.resizeCorners) {
            const dist = Math.hypot(clickX - corner.x, clickY - corner.y);
            if (dist <= 10) {
                isResizing = true;
                canvas.style.cursor = corner.cursor;
                startResizeX = clickX;
                startResizeY = clickY;
                startFontSize = parseInt(sizeSlider.value);
                if (e.cancelable) e.preventDefault();
                return;
            }
        }
    }
    
    // 3. Check click inside the main text boundaries (for moving/dragging)
    if (state.textBounds &&
        clickX >= state.textBounds.minX &&
        clickX <= state.textBounds.maxX &&
        clickY >= state.textBounds.minY &&
        clickY <= state.textBounds.maxY) {
        
        state.isTextSelected = true;
        isDragging = true;
        canvas.style.cursor = 'grabbing';
        
        startDragX = clickX - state.textX;
        startDragY = clickY - state.textY;
        
        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
    } else {
        // Clicked outside: deselect text box
        state.isTextSelected = false;
        drawCanvasPreview();
    }
}

function drag(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const currentX = (clientX - rect.left) * (canvas.width / rect.width);
    const currentY = (clientY - rect.top) * (canvas.height / rect.height);
    
    // A. Wrapping drag action
    if (isWrapping && activeSideHandle) {
        let newWidth = startMaxTextWidth;
        if (state.textAlignment === 'center') {
            newWidth = Math.abs(currentX - state.textX) * 2;
        } else if (state.textAlignment === 'left') {
            newWidth = currentX - state.textX;
        } else if (state.textAlignment === 'right') {
            newWidth = state.textX - currentX;
        }
        
        state.maxTextWidth = Math.max(150, Math.min(1000, newWidth));
        
        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
        return;
    }
    
    // B. Proportional font resizing drag action
    if (isResizing) {
        const dx = currentX - startResizeX;
        const dy = currentY - startResizeY;
        
        const change = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const newSize = startFontSize + (change * 0.25);
        
        const sliderVal = Math.max(20, Math.min(120, Math.round(newSize)));
        sizeSlider.value = sliderVal;
        sizeVal.textContent = `${sliderVal}px`;
        
        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
        return;
    }
    
    // C. Position moving drag action
    if (isDragging) {
        state.textX = currentX - startDragX;
        state.textY = currentY - startDragY;
        
        state.textX = Math.max(50, Math.min(canvas.width - 50, state.textX));
        state.textY = Math.max(100, Math.min(canvas.height - 100, state.textY));
        
        const sliderPercent = Math.round((state.textY / canvas.height) * 100);
        positionSlider.value = sliderPercent;
        positionVal.textContent = `${sliderPercent}%`;
        
        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
        return;
    }
    
    // D. Normal hover cursor feedback
    if (state.isTextSelected) {
        // Check side handles hover
        if (state.sideHandles) {
            for (let side of state.sideHandles) {
                if (Math.hypot(currentX - side.x, currentY - side.y) <= 10) {
                    canvas.style.cursor = side.cursor;
                    return;
                }
            }
        }
        
        // Check corner handles hover
        if (state.resizeCorners) {
            for (let corner of state.resizeCorners) {
                if (Math.hypot(currentX - corner.x, currentY - corner.y) <= 8) {
                    canvas.style.cursor = corner.cursor;
                    return;
                }
            }
        }
    }
    
    // Check main text bounds hover
    if (state.textBounds &&
        currentX >= state.textBounds.minX &&
        currentX <= state.textBounds.maxX &&
        currentY >= state.textBounds.minY &&
        currentY <= state.textBounds.maxY) {
        canvas.style.cursor = 'grab';
    } else {
        canvas.style.cursor = 'default';
    }
}

function endDrag() {
    isDragging = false;
    isResizing = false;
    isWrapping = false;
    activeSideHandle = null;
    canvas.style.cursor = 'default';
}
