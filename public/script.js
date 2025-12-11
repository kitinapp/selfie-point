// script.js - Enhanced GPS School Selfie Point Pro with Frame Integration
class SelfiePointPro {
    constructor() {
        this.initializeElements();
        this.stats = {
            photosTaken: 0,
            messagesSent: 0,
            successRate: 100
        };
        this.currentStream = null;
        this.isCountingDown = false;
        this.isWhatsAppConnected = false;
        this.currentFacingMode = 'user';
        this.availableCameras = [];
        this.retryCount = 0;
        this.maxRetries = 3;
        this.qrCheckInterval = null;
        this.healthCheckInterval = null;
        
        // Frame properties
        this.currentFrame = 'none';
        this.frames = [];
        this.frameOverlay = null;
        this.frameSettings = {
            size: 100,
            opacity: 90
        };
        
        this.init();
    }

    initializeElements() {
        // Core elements
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.preview = document.getElementById('preview');
        this.noPreview = document.getElementById('noPreview');
        
        // Countdown elements
        this.countdown = document.getElementById('countdown');
        this.countdownNumber = this.countdown.querySelector('.countdown-number');
        
        // Frame elements
        this.frameOverlay = document.getElementById('frameOverlay');
        this.framesGallery = document.getElementById('framesGallery');
        this.frameCustomization = document.getElementById('frameCustomization');
        this.frameSearch = document.getElementById('frameSearch');
        this.frameCount = document.getElementById('frameCount');
        
        // UI elements
        this.loadingScreen = document.getElementById('loadingScreen');
        this.mainContainer = document.getElementById('mainContainer');
        this.status = document.getElementById('status');
        this.qrCodeContainer = document.getElementById('qrCodeContainer');
        
        // Buttons
        this.buttons = {
            openCamera: document.getElementById('openCamera'),
            takeSelfie: document.getElementById('takeSelfie'),
            retake: document.getElementById('retake'),
            sendWhatsapp: document.getElementById('sendWhatsapp'),
            flipCamera: document.getElementById('flipCamera'),
            fullscreenBtn: document.getElementById('fullscreenBtn'),
            downloadBtn: document.getElementById('downloadBtn'),
            removeFrame: document.getElementById('removeFrame'),
            resetFrame: document.getElementById('resetFrame')
        };
        
        // Inputs
        this.inputs = {
            phone: document.getElementById('phone'),
            caption: document.getElementById('caption'),
            cameraSelect: document.getElementById('cameraSelect'),
            timerSelect: document.getElementById('timerSelect'),
            enableWatermark: document.getElementById('enableWatermark'),
            frameSize: document.getElementById('frameSize'),
            frameOpacity: document.getElementById('frameOpacity')
        };

        // Stats elements
        this.statsElements = {
            photosTaken: document.getElementById('photosTaken'),
            messagesSent: document.getElementById('messagesSent'),
            totalPhotos: document.getElementById('totalPhotos'),
            totalMessages: document.getElementById('totalMessages'),
            successRate: document.getElementById('successRate'),
            activeUsers: document.getElementById('activeUsers')
        };

        // Watermark elements
        this.watermark = document.querySelector('.school-watermark');
        
        console.log('✅ Elements initialized');
    }

    async init() {
        console.log('🚀 Initializing GPS School Selfie Point Pro...');
        
        try {
            // Set up event listeners
            this.setupEventListeners();
            
            // Load frames
            await this.loadFrames();
            
            // Check server health
            await this.checkServerHealth();
            
            // Load cameras
            await this.loadCameras();
            
            // Start QR code monitoring
            this.startQRMonitoring();
            
            // Show main interface
            this.showMainInterface();
            
            // Start health monitoring
            this.startHealthMonitoring();
            
            console.log('✅ GPS School Selfie Point Pro initialized successfully');
        } catch (error) {
            console.error('❌ Initialization failed:', error);
            this.showStatus('Failed to initialize app. Please refresh the page.', 'error');
        }
    }

    // Frame Management Methods
    async loadFrames() {
        try {
            console.log('🖼️ Loading frames...');
            
            // Define frames with your actual file paths
            this.frames = [
                { 
                    id: 'none', 
                    name: 'No Frame', 
                    path: null,
                    category: 'basic'
                },
                { 
                    id: 'frame1', 
                    name: 'Classic Gold', 
                    path: '/frames/1.png',
                    category: 'elegant'
                },
                { 
                    id: 'frame2', 
                    name: 'Modern Black', 
                    path: '/frames/2.png',
                    category: 'modern'
                },
                { 
                    id: 'frame3', 
                    name: 'Floral Design', 
                    path: '/frames/3.png',
                    category: 'decorative'
                },
                { 
                    id: 'frame4', 
                    name: 'Vintage Style', 
                    path: '/frames/4.png',
                    category: 'vintage'
                },
                { 
                    id: 'frame5', 
                    name: 'Festive Border', 
                    path: '/frames/1.jpg',
                    category: 'festive'
                }
            ];

            this.renderFramesGallery();
            this.updateFrameCount();
            console.log(`✅ ${this.frames.length} frames loaded`);
        } catch (error) {
            console.error('❌ Frame loading error:', error);
            this.showStatus('Could not load frames', 'error');
        }
    }

    renderFramesGallery() {
        if (!this.framesGallery) return;

        const searchTerm = this.frameSearch ? this.frameSearch.value.toLowerCase() : '';
        const filteredFrames = this.frames.filter(frame => 
            frame.name.toLowerCase().includes(searchTerm) ||
            frame.category.toLowerCase().includes(searchTerm)
        );

        this.framesGallery.innerHTML = '';

        if (filteredFrames.length === 0) {
            this.framesGallery.innerHTML = `
                <div class="col-12 text-center py-4">
                    <i class="fas fa-search fa-2x text-muted mb-2"></i>
                    <p class="small text-muted">No frames found matching your search</p>
                </div>
            `;
            return;
        }

        filteredFrames.forEach(frame => {
            const frameItem = document.createElement('div');
            frameItem.className = `frame-item ${frame.id === this.currentFrame ? 'active' : ''}`;
            frameItem.setAttribute('data-frame', frame.id);
            frameItem.setAttribute('data-category', frame.category);
            
            frameItem.innerHTML = `
                <div class="frame-preview ${frame.id === 'none' ? 'no-frame' : ''}">
                    ${frame.id === 'none' ? 
                        '<i class="fas fa-ban"></i>' : 
                        `<img src="${frame.path}" alt="${frame.name}" 
                              onerror="this.style.display='none'; this.parentElement.innerHTML='<i class=\\'fas fa-image\\'></i>'" 
                              loading="lazy">`
                    }
                </div>
                <span class="frame-label">${frame.name}</span>
            `;

            frameItem.addEventListener('click', () => this.selectFrame(frame.id));
            frameItem.addEventListener('dblclick', () => this.previewFrame(frame));
            
            this.framesGallery.appendChild(frameItem);
        });

        this.updateFrameCount(filteredFrames.length);
    }

    updateFrameCount(count = null) {
        if (!this.frameCount) return;
        
        const totalCount = count !== null ? count : this.frames.length;
        const filteredCount = count !== null ? count : this.frames.length;
        
        if (filteredCount === this.frames.length) {
            this.frameCount.textContent = `${totalCount} Frames`;
        } else {
            this.frameCount.textContent = `${filteredCount}/${totalCount} Frames`;
        }
    }

    selectFrame(frameId) {
        console.log(`🖼️ Selecting frame: ${frameId}`);
        
        // Remove active class from all frames
        document.querySelectorAll('.frame-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Add active class to selected frame
        const selectedFrame = document.querySelector(`[data-frame="${frameId}"]`);
        if (selectedFrame) {
            selectedFrame.classList.add('active');
        }

        this.currentFrame = frameId;
        
        // Show/hide customization options
        if (this.frameCustomization) {
            this.frameCustomization.style.display = frameId !== 'none' ? 'block' : 'none';
        }

        // Apply frame to camera view
        this.applyFrameToCamera();

        const frameName = this.getFrameName(frameId);
        this.showStatus(`"${frameName}" frame applied successfully! 🖼️`, 'success');

        // Celebrate frame selection
        if (frameId !== 'none' && typeof confetti === 'function') {
            confetti({
                particleCount: 30,
                spread: 60,
                origin: { y: 0.6 },
                colors: ['#6366f1', '#f59e0b'],
                shapes: ['circle']
            });
        }
    }

    previewFrame(frame) {
        if (frame.id === 'none') return;
        
        this.showStatus(`Previewing "${frame.name}" - Click to apply`, 'info');
        
        // Temporary apply frame for preview
        const tempFrame = this.currentFrame;
        this.selectFrame(frame.id);
        
        // Revert after 3 seconds if not confirmed
        setTimeout(() => {
            if (this.currentFrame === frame.id) {
                this.showStatus(`"${frame.name}" frame applied!`, 'success');
            }
        }, 3000);
    }

    getFrameName(frameId) {
        const frame = this.frames.find(f => f.id === frameId);
        return frame ? frame.name : 'Unknown';
    }

    applyFrameToCamera() {
        // Clear existing frame overlay
        if (this.frameOverlay) {
            this.frameOverlay.innerHTML = '';
        }

        // If no frame selected, return
        if (this.currentFrame === 'none') {
            return;
        }

        // Find selected frame
        const selectedFrame = this.frames.find(f => f.id === this.currentFrame);
        if (!selectedFrame || !selectedFrame.path) {
            return;
        }

        // Create and apply frame overlay
        const frameImg = document.createElement('img');
        frameImg.src = selectedFrame.path;
        frameImg.alt = selectedFrame.name;
        frameImg.style.width = '100%';
        frameImg.style.height = '100%';
        frameImg.style.objectFit = 'cover';
        frameImg.style.borderRadius = '20px';
        
        this.frameOverlay.appendChild(frameImg);
        this.applyFrameCustomization();
    }

    applyFrameCustomization() {
        if (!this.frameOverlay || this.currentFrame === 'none') return;

        const size = this.inputs.frameSize ? parseInt(this.inputs.frameSize.value) : 100;
        const opacity = this.inputs.frameOpacity ? parseInt(this.inputs.frameOpacity.value) : 90;

        this.frameSettings.size = size;
        this.frameSettings.opacity = opacity;

        this.frameOverlay.style.transform = `scale(${size / 100})`;
        this.frameOverlay.style.opacity = `${opacity / 100}`;

        // Update display values
        if (document.getElementById('frameSizeValue')) {
            document.getElementById('frameSizeValue').textContent = size + '%';
        }
        if (document.getElementById('frameOpacityValue')) {
            document.getElementById('frameOpacityValue').textContent = opacity + '%';
        }
    }

    resetFrameSettings() {
        if (this.inputs.frameSize) {
            this.inputs.frameSize.value = 100;
        }
        if (this.inputs.frameOpacity) {
            this.inputs.frameOpacity.value = 90;
        }
        this.applyFrameCustomization();
        this.showStatus('Frame settings reset to default', 'info');
    }

    // Server and Connection Methods
    async checkServerHealth() {
        try {
            const response = await fetch('/health');
            if (!response.ok) throw new Error('Server not responding');
            
            const data = await response.json();
            this.isWhatsAppConnected = data.whatsappReady;
            this.updateConnectionStatus();
            
            console.log('✅ Server health:', data);
            return true;
        } catch (error) {
            console.error('❌ Server health check failed:', error);
            this.showStatus('Server connection issue. Make sure server is running.', 'error');
            return false;
        }
    }

    async checkWhatsAppStatus() {
        try {
            const response = await fetch('/whatsapp-status');
            if (!response.ok) throw new Error('Status check failed');
            
            const status = await response.json();
            this.isWhatsAppConnected = status.isReady;
            this.updateConnectionStatus();
            return status;
        } catch (error) {
            console.error('Status check failed:', error);
            this.isWhatsAppConnected = false;
            this.updateConnectionStatus();
            return { isReady: false };
        }
    }

    updateConnectionStatus() {
        const statusElement = document.getElementById('connectionStatus');
        const dotElement = document.getElementById('connectionDot');
        const whatsappStatus = document.getElementById('whatsappStatus');
        
        if (this.isWhatsAppConnected) {
            if (statusElement) statusElement.textContent = 'WhatsApp Connected';
            if (dotElement) {
                dotElement.className = 'status-dot connected';
            }
            if (whatsappStatus) {
                whatsappStatus.textContent = 'Connected';
                whatsappStatus.className = 'badge bg-success';
            }
        } else {
            if (statusElement) statusElement.textContent = 'Scan QR Code to Connect';
            if (dotElement) {
                dotElement.className = 'status-dot disconnected';
            }
            if (whatsappStatus) {
                whatsappStatus.textContent = 'Disconnected';
                whatsappStatus.className = 'badge bg-warning';
            }
        }
        
        this.validateForm();
    }

    startHealthMonitoring() {
        this.healthCheckInterval = setInterval(async () => {
            await this.checkWhatsAppStatus();
        }, 10000);
    }

    startQRMonitoring() {
        this.qrCheckInterval = setInterval(async () => {
            await this.checkWhatsAppStatus();
        }, 5000);
    }

    stopQRMonitoring() {
        if (this.qrCheckInterval) {
            clearInterval(this.qrCheckInterval);
            this.qrCheckInterval = null;
        }
    }

    // UI Methods
    showMainInterface() {
        setTimeout(() => {
            this.loadingScreen.style.opacity = '0';
            setTimeout(() => {
                this.loadingScreen.style.display = 'none';
                this.mainContainer.style.display = 'block';
                
                this.celebrateStart();
                
                console.log('✅ Main interface loaded');
                this.showStatus('GPS School Selfie Point is ready! 🎉', 'success');
            }, 500);
        }, 1500);
    }

    celebrateStart() {
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 150,
                spread: 100,
                origin: { y: 0.6 },
                colors: ['#6366f1', '#f59e0b', '#10b981', '#ef4444']
            });
        }
    }

    // Camera Methods
    async loadCameras() {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
                throw new Error('Camera API not supported');
            }

            const devices = await navigator.mediaDevices.enumerateDevices();
            this.availableCameras = devices.filter(device => device.kind === 'videoinput');
            
            this.inputs.cameraSelect.innerHTML = '<option value="">Default Camera</option>';
            this.availableCameras.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.text = device.label || `Camera ${index + 1}`;
                this.inputs.cameraSelect.appendChild(option);
            });
            
            console.log(`✅ Found ${this.availableCameras.length} cameras`);
        } catch (error) {
            console.error('❌ Could not load camera list:', error);
            this.showStatus('Cannot access camera list', 'error');
        }
    }

    setupEventListeners() {
        // Camera controls
        this.buttons.openCamera.addEventListener('click', () => this.openCamera());
        this.buttons.takeSelfie.addEventListener('click', () => this.startCountdown());
        this.buttons.retake.addEventListener('click', () => this.retakePhoto());
        this.buttons.sendWhatsapp.addEventListener('click', () => this.sendToWhatsApp());
        this.buttons.flipCamera.addEventListener('click', () => this.flipCamera());
        this.buttons.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.buttons.downloadBtn.addEventListener('click', () => this.downloadPhoto());
        
        // Frame controls
        if (this.buttons.removeFrame) {
            this.buttons.removeFrame.addEventListener('click', () => this.selectFrame('none'));
        }
        if (this.buttons.resetFrame) {
            this.buttons.resetFrame.addEventListener('click', () => this.resetFrameSettings());
        }
        
        // Input events
        this.inputs.cameraSelect.addEventListener('change', () => this.switchCamera());
        this.inputs.phone.addEventListener('input', () => this.validateForm());
        this.inputs.caption.addEventListener('input', () => this.validateForm());
        this.inputs.timerSelect.addEventListener('change', (e) => this.updateTimerBadge(e.target.value));
        
        // Frame customization events
        if (this.inputs.frameSize) {
            this.inputs.frameSize.addEventListener('input', () => this.applyFrameCustomization());
        }
        if (this.inputs.frameOpacity) {
            this.inputs.frameOpacity.addEventListener('input', () => this.applyFrameCustomization());
        }
        
        // Frame search
        if (this.frameSearch) {
            this.frameSearch.addEventListener('input', () => this.renderFramesGallery());
            this.frameSearch.addEventListener('search', () => this.renderFramesGallery());
        }

        // Enter key for phone input
        this.inputs.phone.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !this.buttons.sendWhatsapp.disabled) {
                this.sendToWhatsApp();
            }
        });

        // QR Modal events
        const qrModal = document.getElementById('qrModal');
        if (qrModal) {
            qrModal.addEventListener('show.bs.modal', () => {
                this.loadQRCode();
                this.stopQRMonitoring();
            });
            
            qrModal.addEventListener('hidden.bs.modal', () => {
                this.startQRMonitoring();
            });
        }

        // Handle page visibility changes
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.currentStream) {
                this.stopCamera();
            } else if (!document.hidden) {
                this.checkWhatsAppStatus();
            }
        });

        // Handle online/offline status
        window.addEventListener('online', () => {
            this.showStatus('Connection restored!', 'success');
            this.checkWhatsAppStatus();
        });

        window.addEventListener('offline', () => {
            this.showStatus('No internet connection', 'error');
        });

        // Prevent context menu on canvas
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    async loadQRCode() {
        if (!this.qrCodeContainer) return;

        this.qrCodeContainer.innerHTML = `
            <div class="text-center">
                <div class="spinner-border text-primary mb-2" role="status"></div>
                <p class="small text-muted">Loading QR Code...</p>
            </div>
        `;

        try {
            const response = await fetch('/qr-code');
            const data = await response.json();

            if (data.qr) {
                // Generate QR code
                QRCode.toCanvas(this.qrCodeContainer, data.qr, {
                    width: 200,
                    height: 200,
                    margin: 1,
                    color: {
                        dark: '#25D366',
                        light: '#FFFFFF'
                    }
                }, (error) => {
                    if (error) {
                        console.error('QR Code generation error:', error);
                        this.showQRCodeError();
                    } else {
                        const canvas = this.qrCodeContainer.querySelector('canvas');
                        if (canvas) {
                            canvas.style.borderRadius = '10px';
                            canvas.style.boxShadow = '0 4px 15px rgba(37, 211, 102, 0.3)';
                            canvas.style.border = '2px solid #25D366';
                        }
                    }
                });
            } else if (data.ready) {
                this.qrCodeContainer.innerHTML = `
                    <div class="alert alert-success text-center">
                        <i class="fas fa-check-circle fa-2x mb-2 text-success"></i>
                        <h6>WhatsApp Connected!</h6>
                        <p class="small mb-0">You're ready to share photos!</p>
                    </div>
                `;
            } else {
                this.qrCodeContainer.innerHTML = `
                    <div class="alert alert-warning text-center">
                        <i class="fas fa-sync fa-spin fa-2x mb-2"></i>
                        <h6>Generating QR Code...</h6>
                        <p class="small mb-0">Please wait a moment</p>
                    </div>
                `;
                setTimeout(() => this.loadQRCode(), 2000);
            }
        } catch (error) {
            console.error('QR Code loading error:', error);
            this.showQRCodeError();
        }
    }

    showQRCodeError() {
        if (!this.qrCodeContainer) return;
        
        this.qrCodeContainer.innerHTML = `
            <div class="alert alert-danger text-center">
                <i class="fas fa-exclamation-triangle fa-2x mb-2"></i>
                <h6>Connection Error</h6>
                <p class="small mb-2">Please check server connection</p>
                <button class="btn btn-sm btn-outline-danger" onclick="window.selfieApp.loadQRCode()">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    }

    updateTimerBadge(timerValue) {
        let timerBadge = document.querySelector('.timer-badge');
        if (!timerBadge) {
            timerBadge = document.createElement('span');
            timerBadge.className = 'badge bg-info timer-badge ms-2';
            document.querySelector('.studio-header h3').appendChild(timerBadge);
        }

        if (timerValue > 0) {
            timerBadge.textContent = `${timerValue}s Timer`;
            timerBadge.style.display = 'inline-block';
        } else {
            timerBadge.style.display = 'none';
        }
    }

    async openCamera() {
        try {
            if (this.currentStream) {
                this.stopCamera();
                this.buttons.openCamera.innerHTML = '<i class="fas fa-camera me-2"></i>Start Camera';
                this.buttons.takeSelfie.disabled = true;
                this.showStatus('Camera stopped', 'info');
                return;
            }

            this.showStatus('Starting camera...', 'info');
            
            const constraints = {
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: this.currentFacingMode,
                    deviceId: this.inputs.cameraSelect.value ? { exact: this.inputs.cameraSelect.value } : undefined
                },
                audio: false
            };

            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.currentStream = stream;
            this.video.srcObject = stream;
            
            // Wait for video to be ready
            await new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    this.video.play().then(resolve);
                };
            });

            this.buttons.openCamera.innerHTML = '<i class="fas fa-stop me-2"></i>Stop Camera';
            this.buttons.takeSelfie.disabled = false;
            this.showStatus('Camera activated! 📷', 'success');
            
            // Show watermark when camera is active
            if (this.watermark) {
                this.watermark.style.display = 'block';
            }
            
        } catch (error) {
            console.error('❌ Camera error:', error);
            let errorMessage = 'Camera access denied. ';
            
            if (error.name === 'NotAllowedError') {
                errorMessage += 'Please allow camera permissions and refresh the page.';
            } else if (error.name === 'NotFoundError') {
                errorMessage += 'No camera found. Please check your device.';
            } else if (error.name === 'NotReadableError') {
                errorMessage += 'Camera is already in use by another application.';
            } else {
                errorMessage += error.message;
            }
            
            this.showStatus(errorMessage, 'error');
            this.buttons.takeSelfie.disabled = true;
        }
    }

    async switchCamera() {
        if (this.currentStream) {
            await this.openCamera();
        }
    }

    flipCamera() {
        this.currentFacingMode = this.currentFacingMode === 'user' ? 'environment' : 'user';
        if (this.currentStream) {
            this.stopCamera();
            setTimeout(() => this.openCamera(), 500);
        }
    }

    toggleFullscreen() {
        const elem = document.documentElement;
        
        if (!document.fullscreenElement) {
            if (elem.requestFullscreen) {
                elem.requestFullscreen();
            } else if (elem.webkitRequestFullscreen) {
                elem.webkitRequestFullscreen();
            } else if (elem.msRequestFullscreen) {
                elem.msRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
        }
    }

    stopCamera() {
        if (this.currentStream) {
            this.currentStream.getTracks().forEach(track => {
                track.stop();
            });
            this.currentStream = null;
            this.video.srcObject = null;
            
            // Hide watermark when camera stops
            if (this.watermark) {
                this.watermark.style.display = 'none';
            }
        }
    }

    startCountdown() {
        if (this.isCountingDown || !this.currentStream) return;
        
        this.isCountingDown = true;
        this.buttons.takeSelfie.disabled = true;
        const timerDuration = parseInt(this.inputs.timerSelect.value) || 0;
        
        if (timerDuration === 0) {
            this.capturePhoto();
            this.isCountingDown = false;
            return;
        }
        
        let count = timerDuration;
        
        this.countdown.style.display = 'flex';
        this.countdownNumber.textContent = count;
        
        const countdownInterval = setInterval(() => {
            count--;
            this.countdownNumber.textContent = count;
            
            if (count === 0) {
                clearInterval(countdownInterval);
                this.countdown.style.display = 'none';
                this.capturePhoto();
                this.isCountingDown = false;
            }
        }, 1000);
    }

    capturePhoto() {
        if (!this.video.videoWidth || !this.video.videoHeight) {
            this.showStatus('Camera not ready. Please try again.', 'error');
            return;
        }

        try {
            // Set canvas size to match video
            this.canvas.width = this.video.videoWidth;
            this.canvas.height = this.video.videoHeight;
            
            // Draw video to canvas (flip if front camera for mirror effect)
            if (this.currentFacingMode === 'user') {
                this.ctx.translate(this.canvas.width, 0);
                this.ctx.scale(-1, 1);
            }
            
            this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
            
            // Reset transform
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            
            // Apply frame to captured image if selected
            if (this.currentFrame !== 'none') {
                this.applyFrameToCapturedImage();
            }
            
            // Add GPS School branding to the captured image
            this.addBrandingToCanvas();
            
            // Add capture effects
            this.addCaptureEffect();
            
            this.stats.photosTaken++;
            this.updateStats();
            
            // Show preview
            this.showPreview();
            
            this.showStatus('Photo captured! 📸 Ready to share.', 'success');
            
        } catch (error) {
            console.error('❌ Capture error:', error);
            this.showStatus('Failed to capture photo. Please try again.', 'error');
        }
    }

    async applyFrameToCapturedImage() {
        if (this.currentFrame === 'none') return;

        const selectedFrame = this.frames.find(f => f.id === this.currentFrame);
        if (!selectedFrame || !selectedFrame.path) return;

        try {
            const frameImg = new Image();
            frameImg.crossOrigin = 'anonymous';
            
            await new Promise((resolve, reject) => {
                frameImg.onload = resolve;
                frameImg.onerror = reject;
                frameImg.src = selectedFrame.path;
            });

            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.drawImage(frameImg, 0, 0, this.canvas.width, this.canvas.height);
            
        } catch (error) {
            console.error('❌ Frame application error:', error);
        }
    }

    addBrandingToCanvas() {
        if (!this.inputs.enableWatermark.checked) return;

        // Add GPS School branding text
        this.ctx.font = 'bold 24px Arial';
        this.ctx.fillStyle = 'rgba(99, 102, 241, 0.9)';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('GPS School', 20, 40);
        
        this.ctx.font = '16px Arial';
        this.ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
        this.ctx.textAlign = 'right';
        this.ctx.fillText('I-KITLab Innovation', this.canvas.width - 20, 40);
        
        // Add decorative elements
        this.ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(20, 50);
        this.ctx.lineTo(200, 50);
        this.ctx.stroke();
        
        this.ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
        this.ctx.beginPath();
        this.ctx.moveTo(this.canvas.width - 20, 50);
        this.ctx.lineTo(this.canvas.width - 200, 50);
        this.ctx.stroke();

        // Add timestamp
        this.ctx.font = '14px Arial';
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(new Date().toLocaleDateString(), this.canvas.width - 20, this.canvas.height - 20);
    }

    addCaptureEffect() {
        // Flash effect
        const effect = document.querySelector('.capture-effect');
        if (effect) {
            effect.style.display = 'block';
            setTimeout(() => {
                effect.style.display = 'none';
            }, 300);
        }
        
        // Confetti effect with school colors
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#6366f1', '#f59e0b', '#10b981'],
                shapes: ['circle', 'square']
            });
        }
    }

    showPreview() {
        try {
            const dataUrl = this.canvas.toDataURL('image/jpeg', 0.9);
            this.preview.src = dataUrl;
            this.preview.style.display = 'block';
            this.noPreview.style.display = 'none';
            this.buttons.retake.style.display = 'flex';
            this.buttons.takeSelfie.style.display = 'none';
            this.buttons.downloadBtn.style.display = 'inline-block';
            
            // Show photo stats
            this.updatePhotoStats();
            
            this.validateForm();
        } catch (error) {
            console.error('❌ Preview error:', error);
            this.showStatus('Error displaying preview', 'error');
        }
    }

    updatePhotoStats() {
        const statsContainer = document.getElementById('photoStats');
        const photoDate = document.getElementById('photoDate');
        const photoSize = document.getElementById('photoSize');
        
        if (statsContainer && photoDate && photoSize) {
            const dataUrl = this.canvas.toDataURL('image/jpeg');
            const sizeInKB = Math.round((dataUrl.length * 0.75) / 1024);
            
            photoDate.textContent = new Date().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            photoSize.textContent = `${sizeInKB} KB`;
            statsContainer.style.display = 'flex';
        }
    }

    retakePhoto() {
        this.preview.style.display = 'none';
        this.noPreview.style.display = 'block';
        this.buttons.retake.style.display = 'none';
        this.buttons.takeSelfie.style.display = 'flex';
        this.buttons.downloadBtn.style.display = 'none';
        this.buttons.sendWhatsapp.disabled = true;
        
        // Hide photo stats
        const statsContainer = document.getElementById('photoStats');
        if (statsContainer) {
            statsContainer.style.display = 'none';
        }
        
        this.showStatus('Ready for another photo!', 'info');
    }

    downloadPhoto() {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `gps-school-selfie-${timestamp}.jpg`;
            
            const link = document.createElement('a');
            link.download = filename;
            link.href = this.canvas.toDataURL('image/jpeg', 0.9);
            link.click();
            
            this.showStatus('Photo downloaded! 📥', 'success');
        } catch (error) {
            console.error('❌ Download error:', error);
            this.showStatus('Failed to download photo', 'error');
        }
    }

    validateForm() {
        const hasPhoto = this.preview.style.display !== 'none';
        const phoneValue = this.inputs.phone.value.trim();
        const hasValidPhone = phoneValue.length >= 10 && /^\d+$/.test(phoneValue);
        
        this.buttons.sendWhatsapp.disabled = !(hasPhoto && hasValidPhone && this.isWhatsAppConnected);
    }

    updateStats() {
        // Update all stat elements
        Object.keys(this.statsElements).forEach(key => {
            if (this.statsElements[key]) {
                if (key === 'successRate') {
                    const rate = this.stats.photosTaken > 0 ? 
                        Math.round((this.stats.messagesSent / this.stats.photosTaken) * 100) : 100;
                    this.statsElements[key].textContent = rate + '%';
                } else {
                    this.statsElements[key].textContent = this.stats[key] || 0;
                }
            }
        });
    }

    async sendToWhatsApp() {
        console.log('🔄 Starting WhatsApp send process...');
        
        // Double-check WhatsApp status
        const status = await this.checkWhatsAppStatus();
        if (!status.isReady) {
            this.showStatus('WhatsApp not connected. Click QR Code button to connect.', 'error');
            return;
        }

        const phone = this.inputs.phone.value.trim();
        const caption = this.inputs.caption.value.trim();
        
        console.log('📱 Phone:', phone, 'Caption:', caption);
        
        if (!phone) {
            this.showStatus('Please enter a phone number.', 'error');
            return;
        }

        if (!this.preview.src || this.preview.style.display === 'none') {
            this.showStatus('Please take a photo first.', 'error');
            return;
        }

        this.setSendButtonLoading(true);
        this.showStatus('Sending to WhatsApp...', 'info');

        try {
            console.log('📤 Preparing image data...');
            const imageData = this.canvas.toDataURL('image/jpeg', 0.9);
            
            const payload = {
                image: imageData,
                number: phone,
                caption: caption || '📸 Captured at GPS School I-KITLab Innovation Competition! 🏫✨ #GPSSchool #IKITLab #Innovation2024'
            };

            console.log('🚀 Sending request to server...');
            
            const response = await fetch('/send-image', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            console.log('📨 Response status:', response.status);
            
            const result = await response.json();
            console.log('📄 Response data:', result);
            
            if (result.success) {
                this.stats.messagesSent++;
                this.updateStats();
                this.showStatus('✅ ' + result.message, 'success');
                
                // Celebration with school colors
                if (typeof confetti === 'function') {
                    confetti({
                        particleCount: 150,
                        spread: 100,
                        origin: { y: 0.6 },
                        colors: ['#6366f1', '#f59e0b', '#10b981'],
                        shapes: ['circle', 'square']
                    });
                }
                
                // Reset form after success
                setTimeout(() => {
                    this.retakePhoto();
                    this.inputs.phone.value = '';
                }, 3000);
            } else {
                throw new Error(result.error || 'Unknown error occurred');
            }
        } catch (error) {
            console.error('❌ Send error:', error);
            
            let userMessage = 'Failed to send. ';
            
            if (error.message.includes('Failed to fetch')) {
                userMessage += 'Server connection failed. Make sure the server is running.';
            } else if (error.message.includes('network')) {
                userMessage += 'Network error. Check your internet connection.';
            } else if (error.message.includes('not registered')) {
                userMessage += 'Phone number not registered on WhatsApp.';
            } else if (error.message.includes('blocked')) {
                userMessage += 'Cannot send message. You may be blocked.';
            } else {
                userMessage += error.message;
            }
            
            this.showStatus('❌ ' + userMessage, 'error');
        } finally {
            this.setSendButtonLoading(false);
        }
    }

    setSendButtonLoading(loading) {
        const sendBtn = this.buttons.sendWhatsapp;
        const loadingEl = sendBtn.querySelector('.send-loading');
        const textEl = sendBtn.querySelector('span');
        
        if (loading) {
            textEl.style.visibility = 'hidden';
            if (loadingEl) loadingEl.style.display = 'inline-block';
            sendBtn.disabled = true;
        } else {
            textEl.style.visibility = 'visible';
            if (loadingEl) loadingEl.style.display = 'none';
            this.validateForm();
        }
    }

    showStatus(message, type = 'info') {
        if (!this.status) return;
        
        this.status.textContent = message;
        this.status.className = `status-message alert alert-${type === 'error' ? 'danger' : type} mt-2`;
        this.status.style.display = 'block';
        
        // Auto-hide messages
        const hideDelay = type === 'success' ? 5000 : type === 'info' ? 3000 : 0;
        
        if (hideDelay > 0) {
            setTimeout(() => {
                if (this.status.textContent === message) {
                    this.status.style.display = 'none';
                }
            }, hideDelay);
        }
    }

    // Cleanup method
    destroy() {
        this.stopCamera();
        this.stopQRMonitoring();
        
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
        }
        
        console.log('🧹 GPS School Selfie Point Pro cleaned up');
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM loaded, starting GPS School Selfie Point Pro...');
    window.selfieApp = new SelfiePointPro();
});

// Cleanup when page unloads
window.addEventListener('beforeunload', () => {
    if (window.selfieApp) {
        window.selfieApp.destroy();
    }
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    if (window.selfieApp) {
        window.selfieApp.showStatus('An unexpected error occurred', 'error');
    }
});

// Export for global access
window.SelfiePointPro = SelfiePointPro;