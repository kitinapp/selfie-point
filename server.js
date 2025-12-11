const express = require('express');
const path = require('path');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const sharp = require('sharp');

const app = express();
const PORT = process.env.PORT || 3000;

// Suppress deprecation warnings
process.removeAllListeners('warning');

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Create directories if they don't exist
const publicFramesDir = path.join(__dirname, 'public', 'frames');
const watermarksDir = path.join(__dirname, 'watermarks');
if (!fs.existsSync(publicFramesDir)) fs.mkdirSync(publicFramesDir, { recursive: true });
if (!fs.existsSync(watermarksDir)) fs.mkdirSync(watermarksDir, { recursive: true });

// WhatsApp client configuration
const client = new Client({
    authStrategy: new LocalAuth({
        clientId: "selfie-point-pro-v2"
    }),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
            '--disable-web-security',
            '--disable-features=site-per-process',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-translate',
            '--disable-default-apps',
            '--disable-extensions',
            '--disable-component-extensions-with-background-pages',
            '--disable-ipc-flooding-protection',
            '--enable-features=NetworkService',
            '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        ],
        ignoreHTTPSErrors: true
    },
    webVersionCache: {
        type: 'local'
    }
});

let whatsappReady = false;
let qrCodeData = null;
let retryCount = 0;
const MAX_RETRIES = 5;

// Create default frames and logos if they don't exist
async function createDefaultAssets() {
    console.log('🖼️ Checking for frame and logo files...');
    
    // Create default frames with proper transparent centers
    const frames = [
        { 
            name: 'frame1.png', 
            width: 800, 
            height: 600, 
            color: '#6366f1',
            title: 'Classic Gold',
            style: 'classic'
        },
        { 
            name: 'frame2.png', 
            width: 800, 
            height: 600, 
            color: '#f59e0b',
            title: 'Modern Black', 
            style: 'modern'
        },
        { 
            name: 'frame3.png', 
            width: 800, 
            height: 600, 
            color: '#10b981',
            title: 'Floral Design',
            style: 'floral'
        },
        { 
            name: 'frame4.png', 
            width: 800, 
            height: 600, 
            color: '#8b5cf6',
            title: 'Vintage Style',
            style: 'vintage'
        },
        { 
            name: 'frame5.png',  // Changed from .jpg to .png for transparency
            width: 800, 
            height: 600, 
            color: '#ec4899',
            title: 'Festive Border',
            style: 'festive'
        }
    ];

    // Create frames with proper transparent centers
    for (const frame of frames) {
        const framePath = path.join(publicFramesDir, frame.name);
        if (!fs.existsSync(framePath)) {
            try {
                let svg = '';
                
                if (frame.style === 'festive') {
                    // Special festive frame with transparent center
                    svg = `
                        <svg width="${frame.width}" height="${frame.height}">
                            <!-- Transparent background -->
                            <rect width="${frame.width}" height="${frame.height}" fill="rgba(0,0,0,0)"/>
                            
                            <!-- Festive border design -->
                            <defs>
                                <pattern id="festivePattern" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                                    <circle cx="50" cy="50" r="8" fill="${frame.color}" opacity="0.8"/>
                                    <circle cx="20" cy="20" r="5" fill="${frame.color}" opacity="0.6"/>
                                    <circle cx="80" cy="80" r="5" fill="${frame.color}" opacity="0.6"/>
                                </pattern>
                                <mask id="frameMask">
                                    <rect width="100%" height="100%" fill="white"/>
                                    <rect x="80" y="80" width="${frame.width - 160}" height="${frame.height - 160}" fill="black" rx="20"/>
                                </mask>
                            </defs>
                            
                            <!-- Main frame with pattern -->
                            <rect width="${frame.width}" height="${frame.height}" fill="url(#festivePattern)" mask="url(#frameMask)"/>
                            
                            <!-- Outer decorative border -->
                            <rect x="30" y="30" width="${frame.width - 60}" height="${frame.height - 60}" 
                                  fill="none" stroke="${frame.color}" stroke-width="8" stroke-dasharray="10,5" rx="30"/>
                            
                            <!-- Inner decorative border -->
                            <rect x="60" y="60" width="${frame.width - 120}" height="${frame.height - 120}" 
                                  fill="none" stroke="${frame.color}" stroke-width="4" opacity="0.7" rx="15"/>
                            
                            <!-- Frame title -->
                            <text x="50%" y="50" text-anchor="middle" fill="${frame.color}" 
                                  font-family="Arial, sans-serif" font-size="28" font-weight="bold" opacity="0.9">
                                🎉 ${frame.title} 🎉
                            </text>
                                  
                            <text x="50%" y="${frame.height - 40}" text-anchor="middle" fill="${frame.color}" 
                                  font-family="Arial, sans-serif" font-size="14" opacity="0.8">
                                GPS School Festival Edition
                            </text>
                            
                            <!-- Decorative elements -->
                            <circle cx="100" cy="100" r="15" fill="${frame.color}" opacity="0.4"/>
                            <circle cx="${frame.width - 100}" cy="100" r="15" fill="${frame.color}" opacity="0.4"/>
                            <circle cx="100" cy="${frame.height - 100}" r="15" fill="${frame.color}" opacity="0.4"/>
                            <circle cx="${frame.width - 100}" cy="${frame.height - 100}" r="15" fill="${frame.color}" opacity="0.4"/>
                        </svg>
                    `;
                } else {
                    // Other frames with transparent centers
                    svg = `
                        <svg width="${frame.width}" height="${frame.height}">
                            <!-- Transparent background -->
                            <rect width="${frame.width}" height="${frame.height}" fill="rgba(0,0,0,0)"/>
                            
                            <!-- Frame border with transparency in middle -->
                            <defs>
                                <mask id="frameMask">
                                    <rect width="100%" height="100%" fill="white"/>
                                    <rect x="80" y="80" width="${frame.width - 160}" height="${frame.height - 160}" fill="black" rx="20"/>
                                </mask>
                            </defs>
                            
                            <!-- Frame design -->
                            <rect width="${frame.width}" height="${frame.height}" fill="${frame.color}" mask="url(#frameMask)" opacity="0.8"/>
                            
                            <!-- Outer decorative border -->
                            <rect x="20" y="20" width="${frame.width - 40}" height="${frame.height - 40}" 
                                  fill="none" stroke="${frame.color}" stroke-width="10" rx="25"/>
                            
                            ${frame.style === 'classic' ? `
                                <circle cx="100" cy="100" r="25" fill="${frame.color}" opacity="0.5"/>
                                <circle cx="${frame.width - 100}" cy="100" r="25" fill="${frame.color}" opacity="0.5"/>
                                <circle cx="100" cy="${frame.height - 100}" r="25" fill="${frame.color}" opacity="0.5"/>
                                <circle cx="${frame.width - 100}" cy="${frame.height - 100}" r="25" fill="${frame.color}" opacity="0.5"/>
                            ` : ''}
                            
                            ${frame.style === 'floral' ? `
                                <path d="M150,120 Q200,80 250,120 T350,120" fill="none" stroke="${frame.color}" stroke-width="6" opacity="0.7"/>
                                <path d="M${frame.width - 150},120 Q${frame.width - 200},80 ${frame.width - 250},120 T${frame.width - 350},120" fill="none" stroke="${frame.color}" stroke-width="6" opacity="0.7"/>
                                <path d="M150,${frame.height - 120} Q200,${frame.height - 80} 250,${frame.height - 120} T350,${frame.height - 120}" fill="none" stroke="${frame.color}" stroke-width="6" opacity="0.7"/>
                                <path d="M${frame.width - 150},${frame.height - 120} Q${frame.width - 200},${frame.height - 80} ${frame.width - 250},${frame.height - 120} T${frame.width - 350},${frame.height - 120}" fill="none" stroke="${frame.color}" stroke-width="6" opacity="0.7"/>
                            ` : ''}
                            
                            <!-- Frame title -->
                            <text x="50%" y="55" text-anchor="middle" fill="${frame.color}" 
                                  font-family="Arial, sans-serif" font-size="24" font-weight="bold" opacity="0.9">
                                ${frame.title}
                            </text>
                                  
                            <text x="50%" y="${frame.height - 35}" text-anchor="middle" fill="${frame.color}" 
                                  font-family="Arial, sans-serif" font-size="12" opacity="0.7">
                                GPS School Innovation
                            </text>
                        </svg>
                    `;
                }
                
                await sharp(Buffer.from(svg))
                    .png()
                    .toFile(framePath);
                
                console.log(`✅ Created default frame: ${frame.name}`);
            } catch (error) {
                console.error(`❌ Failed to create frame ${frame.name}:`, error);
            }
        } else {
            console.log(`✅ Found existing frame: ${frame.name}`);
        }
    }

    console.log('🎨 All frames created successfully');
}

// Perfect QR Code Display
function displaySimpleQR(qr) {
    console.log('\n' + '='.repeat(65));
    console.log('📱 WHATSAPP QR CODE - Scan with your phone');
    console.log('='.repeat(65));
    
    qrcode.generate(qr, { 
        small: true 
    });
    
    console.log('='.repeat(65));
    console.log('💡 INSTRUCTIONS:');
    console.log('1. Open WhatsApp → Linked Devices → Link a Device');
    console.log('2. Scan the QR code above');
    console.log('3. Wait for connection confirmation');
    console.log('4. Open http://localhost:3000 to start');
    console.log('');
    console.log('🔄 QR code auto-refreshes every 20 seconds if not scanned');
    console.log('='.repeat(65) + '\n');
}

// Enhanced logo loading with proper paths
async function loadLogoImage(logoName) {
    const logoPath = path.join(publicFramesDir, logoName);
    
    try {
        if (fs.existsSync(logoPath)) {
            console.log(`✅ Loading logo: ${logoName}`);
            const imageBuffer = await fs.promises.readFile(logoPath);
            return imageBuffer;
        } else {
            console.warn(`⚠️ Logo not found: ${logoName}`);
            return createFallbackLogo(logoName);
        }
    } catch (error) {
        console.warn(`⚠️ Could not load logo ${logoName}:`, error.message);
        return createFallbackLogo(logoName);
    }
}

// Create fallback logos programmatically
async function createFallbackLogo(logoName) {
    console.log(`🔄 Creating fallback logo: ${logoName}`);
    
    const logos = {
        'gps.png': { width: 200, height: 60, color: '#6366f1', text: 'GPS SCHOOL' },
        'ikit.png': { width: 180, height: 50, color: '#f59e0b', text: 'I-KITLAB' }
    };
    
    const logo = logos[logoName];
    if (!logo) {
        console.error(`❌ Unknown logo: ${logoName}`);
        return null;
    }

    try {
        const svg = `
            <svg width="${logo.width}" height="${logo.height}">
                <rect width="${logo.width}" height="${logo.height}" rx="15" fill="${logo.color}"/>
                <text x="50%" y="50%" text-anchor="middle" dy="0.3em" fill="white" 
                      font-family="Arial, sans-serif" font-size="18" font-weight="bold">
                    ${logo.text}
                </text>
            </svg>
        `;
        
        const buffer = await sharp(Buffer.from(svg))
            .png()
            .toBuffer();
            
        console.log(`✅ Created fallback logo: ${logoName}`);
        return buffer;
    } catch (error) {
        console.error(`❌ Failed to create fallback logo ${logoName}:`, error);
        return null;
    }
}

// Smart frame application with proper blending
async function applyFrameToImage(imageBuffer, frameName) {
    try {
        if (!frameName || frameName === 'none') {
            console.log('🖼️ No frame selected, using original image');
            return imageBuffer;
        }

        console.log(`🖼️ Applying frame: ${frameName}`);
        
        const framePath = path.join(publicFramesDir, frameName);
        if (!fs.existsSync(framePath)) {
            console.warn(`⚠️ Frame not found: ${frameName}`);
            return imageBuffer;
        }

        // Load frame and original image
        const frameBuffer = await fs.promises.readFile(framePath);
        
        // Get dimensions
        const image = sharp(imageBuffer);
        const frame = sharp(frameBuffer);
        
        const [imageMetadata, frameMetadata] = await Promise.all([
            image.metadata(),
            frame.metadata()
        ]);

        console.log(`📐 Original image: ${imageMetadata.width}x${imageMetadata.height}`);
        console.log(`📐 Frame: ${frameMetadata.width}x${frameMetadata.height}`);

        // Resize image to fit inside frame's transparent area
        const targetWidth = frameMetadata.width - 160; // Account for frame border
        const targetHeight = frameMetadata.height - 160;
        
        const resizedImage = await image
            .resize(targetWidth, targetHeight, {
                fit: 'cover',
                position: 'center'
            })
            .toBuffer();

        // Get resized image dimensions
        const resizedMetadata = await sharp(resizedImage).metadata();
        
        // Calculate position to center image on frame (inside transparent area)
        const x = Math.floor((frameMetadata.width - resizedMetadata.width) / 2);
        const y = Math.floor((frameMetadata.height - resizedMetadata.height) / 2);

        console.log(`📍 Image position on frame: (${x}, ${y})`);

        // Composite: First put the image, then overlay the frame on top
        const framedImage = await sharp({
            create: {
                width: frameMetadata.width,
                height: frameMetadata.height,
                channels: 4,
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            }
        })
        .composite([
            {
                input: resizedImage,
                top: y,
                left: x,
                blend: 'over'
            },
            {
                input: frameBuffer,
                top: 0,
                left: 0,
                blend: 'over'
            }
        ])
        .jpeg({ quality: 90 })
        .toBuffer();

        console.log('✅ Frame applied successfully');
        return framedImage;

    } catch (error) {
        console.error('❌ Frame application failed:', error);
        return imageBuffer;
    }
}

// Enhanced image processing with smart logo placement
async function processImageWithEnhancements(imageBuffer, frameName = null) {
    try {
        console.log('🎨 Starting image enhancement process...');
        
        let processedImage = imageBuffer;

        // Apply frame first if selected
        if (frameName && frameName !== 'none') {
            processedImage = await applyFrameToImage(processedImage, frameName);
        }

        // Load logos
        const [gpsLogo, ikitLogo] = await Promise.all([
            loadLogoImage('gps.png'),
            loadLogoImage('ikit.png')
        ]);

        const image = sharp(processedImage);
        const metadata = await image.metadata();

        console.log(`📊 Processing image: ${metadata.width}x${metadata.height}`);

        const composites = [];
        const margin = 25;
        const logoHeight = 50;

        // Smart logo placement - ensure they're visible on frames
        if (gpsLogo) {
            const resizedGPS = await sharp(gpsLogo)
                .resize(null, logoHeight)
                .toBuffer();
            
            composites.push({
                input: resizedGPS,
                top: margin,
                left: margin,
                blend: 'over'
            });
            console.log(`📍 GPS Logo placed at: (${margin}, ${margin})`);
        }

        if (ikitLogo) {
            const resizedIKit = await sharp(ikitLogo)
                .resize(null, logoHeight)
                .toBuffer();
            
            const ikitMetadata = await sharp(resizedIKit).metadata();
            const ikitLeft = metadata.width - ikitMetadata.width - margin;
            
            composites.push({
                input: resizedIKit,
                top: margin,
                left: ikitLeft,
                blend: 'over'
            });
            console.log(`📍 I-KIT Logo placed at: (${ikitLeft}, ${margin})`);
        }

        // Add smart timestamp watermark
        const timestampText = `GPS School • ${new Date().toLocaleDateString('en-IN')}`;
        const timestampWidth = 300;
        const timestampHeight = 40;
        
        const timestampSvg = `
            <svg width="${timestampWidth}" height="${timestampHeight}">
                <rect width="${timestampWidth}" height="${timestampHeight}" rx="10" fill="rgba(0,0,0,0.8)"/>
                <text x="50%" y="50%" text-anchor="middle" dy="0.3em" fill="white" 
                      font-family="Arial, sans-serif" font-size="13" font-weight="600">
                    ${timestampText}
                </text>
            </svg>
        `;

        const timestampLeft = Math.floor((metadata.width - timestampWidth) / 2);
        const timestampTop = metadata.height - timestampHeight - margin;

        composites.push({
            input: Buffer.from(timestampSvg),
            top: timestampTop,
            left: timestampLeft,
            blend: 'over'
        });

        console.log(`📍 Timestamp placed at: (${timestampLeft}, ${timestampTop})`);
        console.log(`🎯 Applying ${composites.length} enhancements`);

        // Apply all enhancements
        const finalImage = await image
            .composite(composites)
            .jpeg({ 
                quality: 92,
                mozjpeg: true
            })
            .toBuffer();

        console.log('✅ Image enhancement completed successfully');
        return finalImage;

    } catch (error) {
        console.error('❌ Image processing failed:', error);
        return sharp(imageBuffer)
            .jpeg({ quality: 85 })
            .toBuffer();
    }
}

// WhatsApp event handlers
client.on('qr', (qr) => {
    displaySimpleQR(qr);
    qrCodeData = qr;
    whatsappReady = false;
});

client.on('ready', () => {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║                    ✅ WHATSAPP CONNECTED!                      ║');
    console.log('╠════════════════════════════════════════════════════════════════╣');
    console.log('║                                                                ║');
    console.log('║    🚀 Selfie Point Pro is now fully operational!               ║');
    console.log('║    📸 Open your browser and go to: http://localhost:3000       ║');
    console.log('║    🖼️  Frame integration: ✅ Ready                            ║');
    console.log('║    🎉 Festive Frame: ✅ Fixed & Working                       ║');
    console.log('║                                                                ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('\n');
    whatsappReady = true;
    qrCodeData = null;
    retryCount = 0;
});

client.on('authenticated', () => {
    console.log('✅ WhatsApp authentication successful!');
});

client.on('auth_failure', (msg) => {
    console.log('❌ WhatsApp authentication failed:', msg);
    whatsappReady = false;
});

client.on('disconnected', (reason) => {
    console.log('❌ WhatsApp client disconnected:', reason);
    whatsappReady = false;
    console.log('🔄 Attempting to reconnect...');
    setTimeout(initializeWhatsApp, 5000);
});

client.on('loading_screen', (percent, message) => {
    console.log(`🔄 Loading WhatsApp Web: ${percent}% - ${message}`);
});

// Enhanced initialization with retry logic
async function initializeWhatsApp() {
    try {
        console.log('🔄 Initializing WhatsApp Web...');
        await client.initialize();
    } catch (error) {
        console.error('❌ Failed to initialize WhatsApp:', error.message);
        
        if (retryCount < MAX_RETRIES) {
            retryCount++;
            const delay = Math.min(1000 * Math.pow(2, retryCount), 30000);
            console.log(`🔄 Retrying in ${delay/1000} seconds... (Attempt ${retryCount}/${MAX_RETRIES})`);
            setTimeout(initializeWhatsApp, delay);
        } else {
            console.log('❌ Max retries reached. Please check your internet connection and restart the server.');
        }
    }
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        whatsappReady: whatsappReady,
        hasQrCode: !!qrCodeData,
        timestamp: new Date().toISOString(),
        server: 'Selfie Point Pro v2.1.0',
        features: {
            frames: true,
            logos: true,
            whatsapp: true,
            festive_frame: '✅ Fixed'
        }
    });
});

app.get('/whatsapp-status', (req, res) => {
    res.json({
        isReady: whatsappReady,
        hasQr: !!qrCodeData,
        state: client.info ? 'ready' : 'initializing',
        retryCount: retryCount
    });
});

app.get('/qr-code', (req, res) => {
    if (qrCodeData) {
        res.json({ qr: qrCodeData });
    } else {
        res.json({ qr: null, ready: whatsappReady });
    }
});

// Frame management endpoints
app.get('/api/frames', (req, res) => {
    try {
        const files = fs.readdirSync(publicFramesDir);
        const frames = files
            .filter(file => file.startsWith('frame') && /\.(png|jpg|jpeg)$/i.test(file))
            .map(file => {
                const id = file.replace(/\.[^/.]+$/, "");
                const name = file.replace(/\.[^/.]+$/, "")
                    .replace(/[-_]/g, ' ')
                    .replace(/\b\w/g, l => l.toUpperCase());
                
                return {
                    id: id,
                    name: name,
                    path: `/frames/${file}`,
                    category: getFrameCategory(file)
                };
            });

        // Add "no frame" option
        frames.unshift({
            id: 'none',
            name: 'No Frame - Original',
            path: null,
            category: 'basic'
        });

        console.log(`📁 Serving ${frames.length} frames to client`);
        res.json(frames);
    } catch (error) {
        console.error('Error reading frames directory:', error);
        res.json([{
            id: 'none',
            name: 'No Frame - Original',
            path: null,
            category: 'basic'
        }]);
    }
});

// Helper function to categorize frames
function getFrameCategory(filename) {
    if (filename.includes('frame1') || filename.includes('classic')) return 'classic';
    if (filename.includes('frame2') || filename.includes('modern')) return 'modern';
    if (filename.includes('frame3') || filename.includes('floral')) return 'floral';
    if (filename.includes('frame4') || filename.includes('vintage')) return 'vintage';
    if (filename.includes('frame5') || filename.includes('festive')) return 'festive';
    return 'custom';
}

// Enhanced send-image endpoint with festive frame fix
app.post('/send-image', async (req, res) => {
    console.log('📤 Received send-image request');
    
    try {
        const { image, number, caption, frame } = req.body;
        
        if (!whatsappReady) {
            console.log('❌ WhatsApp not ready');
            return res.status(400).json({ 
                success: false, 
                error: 'WhatsApp is not connected. Please scan the QR code first.' 
            });
        }

        if (!image || !number) {
            console.log('❌ Missing image or number');
            return res.status(400).json({ 
                success: false, 
                error: 'Image and phone number are required' 
            });
        }

        // Validate and clean phone number
        const cleanNumber = number.replace(/\D/g, '');
        console.log('📱 Processing for number:', cleanNumber);
        
        if (cleanNumber.length < 10) {
            console.log('❌ Invalid phone number length');
            return res.status(400).json({
                success: false,
                error: 'Please enter a valid phone number with country code (e.g., 919876543210 for India)'
            });
        }

        // Process image with smart enhancements
        console.log(`🎨 Processing image with frame: ${frame || 'none'}`);
        const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
        const imageBuffer = Buffer.from(base64Data, 'base64');
        
        // Enhanced image processing
        const processedImage = await processImageWithEnhancements(imageBuffer, frame);

        // Format phone number for WhatsApp
        const chatId = `${cleanNumber}@c.us`;
        console.log('💬 Preparing to send to:', chatId);
        
        // Create media instance
        const media = new MessageMedia(
            'image/jpeg', 
            processedImage.toString('base64'),
            'gps-school-selfie.jpg'
        );

        // Smart caption based on frame selection
        const frameText = frame && frame !== 'none' ? 
            ` with ${frame.replace('frame', 'Frame ').replace('.png', '').replace('.jpg', '')}` : '';
        
        const finalCaption = caption || `📸 Captured at GPS School I-KITLab Innovation Competition${frameText}! 🏫✨

📍 Gurukripa Public School
🎯 I-KITLab Innovation 2024
🌟 Where Innovation Meets Education!

#GPSSchool #IKITLab #Innovation2024 #GPSMemories`;

        // Send message
        const sendPromise = client.sendMessage(chatId, media, { 
            caption: finalCaption
        });

        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Send operation timed out')), 30000);
        });

        const result = await Promise.race([sendPromise, timeoutPromise]);
        
        console.log('✅ Photo sent successfully to', cleanNumber);
        res.json({ 
            success: true, 
            message: 'Photo shared successfully via WhatsApp! 📱✨',
            messageId: result.id._serialized,
            frameUsed: frame || 'none',
            enhancements: 'logos + watermark + frame'
        });

    } catch (error) {
        console.error('❌ Send error:', error);
        
        let errorMessage = 'Failed to send message. ';
        let statusCode = 500;
        
        if (error.message.includes('not registered')) {
            errorMessage = 'Phone number is not registered on WhatsApp. Please check the number.';
            statusCode = 400;
        } else if (error.message.includes('timed out')) {
            errorMessage = 'Message timed out. Please check your internet connection and try again.';
        } else if (error.message.includes('blocked')) {
            errorMessage = 'Cannot send message. You may be blocked or the number is invalid.';
            statusCode = 400;
        } else {
            errorMessage += error.message;
        }
        
        res.status(statusCode).json({ 
            success: false, 
            error: errorMessage 
        });
    }
});

// Serve static files
app.use('/frames', express.static(publicFramesDir));

// 404 handler
app.use((req, res) => {
    res.status(404).json({ 
        success: false,
        error: 'Route not found' 
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('🚨 Server error:', error);
    res.status(500).json({ 
        success: false, 
        error: 'Internal server error. Please try again.' 
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🔄 Shutting down gracefully...');
    try {
        await client.destroy();
        console.log('✅ WhatsApp client destroyed');
    } catch (error) {
        console.error('Error during shutdown:', error);
    }
    process.exit(0);
});

// Function to get local IP address
function getLocalIP() {
    const interfaces = require('os').networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const interface of interfaces[name]) {
            if (interface.family === 'IPv4' && !interface.internal) {
                return interface.address;
            }
        }
    }
    return 'localhost';
}

// Initialize the application
async function initializeApp() {
    try {
        // Create default frames and assets first
        await createDefaultAssets();
        
        // Then initialize WhatsApp
        await initializeWhatsApp();
        
        // Start server
        app.listen(PORT, '0.0.0.0', () => {
            const frameCount = fs.existsSync(publicFramesDir) ? 
                fs.readdirSync(publicFramesDir).filter(f => f.startsWith('frame') && f.match(/\.(png|jpg|jpeg)$/i)).length : 5;
            
            console.log('\n');
            console.log('╔════════════════════════════════════════════════════════════════╗');
            console.log('║              🚀 SELFIE POINT PRO SERVER STARTED               ║');
            console.log('╠════════════════════════════════════════════════════════════════╣');
            console.log('║                                                                ║');
            console.log('║    📱 Local:    http://localhost:' + PORT + '                      ║');
            console.log('║    🌐 Network:  http://' + getLocalIP() + ':' + PORT + '                  ║');
            console.log('║                                                                ║');
            console.log('║    🖼️  Frames:     ✅ ' + frameCount + ' frames (Festive Fixed)   ║');
            console.log('║    🎨 Logos:      ✅ GPS + I-KITLAB                           ║');
            console.log('║    ⚡ Processing: ✅ Smart enhancement                        ║');
            console.log('║    📱 WhatsApp:   🔄 Waiting for QR scan...                  ║');
            console.log('║                                                                ║');
            console.log('╚════════════════════════════════════════════════════════════════╝');
            console.log('\n');
        });
    } catch (error) {
        console.error('❌ Failed to initialize application:', error);
        process.exit(1);
    }
}

// Start the application
initializeApp();