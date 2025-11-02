/**
 * Steganography Helper Module
 * LSB Steganography with HMAC Authentication for Product Verification
 */

const SteganographyHelper = (function() {
    
    // ============================================
    // CONFIGURATION
    // ============================================
    
    const CONFIG = {
        SECRET_KEY: 'BLOCKAUTH_MANUFACTURER_KEY_2025', // Change this for your deployment
        IMAGE_SIZE: 512, // 512x512 for better quality
        IMAGE_FORMAT: 'image/png', // Must be PNG for lossless steganography
    };
    
    // ============================================
    // HMAC SIGNATURE FUNCTIONS
    // ============================================
    
    /**
     * Generate HMAC-SHA256 signature
     */
    async function generateHMAC(message, key) {
        const encoder = new TextEncoder();
        const keyData = encoder.encode(key);
        const messageData = encoder.encode(message);
        
        const cryptoKey = await crypto.subtle.importKey(
            'raw',
            keyData,
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['sign']
        );
        
        const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
        const hashArray = Array.from(new Uint8Array(signature));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    }
    
    /**
     * Verify HMAC signature
     */
    async function verifyHMAC(message, signature, key) {
        const expectedSignature = await generateHMAC(message, key);
        return expectedSignature === signature;
    }
    
    // ============================================
    // IMAGE GENERATION FUNCTIONS
    // ============================================
    
    /**
     * Generate base image with product branding (Fallback - no Gemini)
     */
    function generateBaseImage(brand, productName, productType = '') {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { alpha: true });
        
        canvas.width = CONFIG.IMAGE_SIZE;
        canvas.height = CONFIG.IMAGE_SIZE;
        
        // Create gradient background
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(0.5, '#764ba2');
        gradient.addColorStop(1, '#f093fb');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Add texture/noise for better steganography capacity
        for (let i = 0; i < 8000; i++) {
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height;
            const size = Math.random() * 2;
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.15})`;
            ctx.fillRect(x, y, size, size);
        }
        
        // Add decorative shapes (sticker-like)
        ctx.save();
        ctx.globalAlpha = 0.1;
        for (let i = 0; i < 5; i++) {
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height;
            const radius = 20 + Math.random() * 60;
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        
        // Main content area - white rounded rectangle (sticker effect)
        const padding = 40;
        const contentX = padding;
        const contentY = canvas.height / 2 - 120;
        const contentWidth = canvas.width - (padding * 2);
        const contentHeight = 240;
        const cornerRadius = 30;
        
        // Shadow for sticker effect
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 10;
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        roundRect(ctx, contentX, contentY, contentWidth, contentHeight, cornerRadius);
        ctx.fill();
        
        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        
        // Add decorative border
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 4;
        roundRect(ctx, contentX, contentY, contentWidth, contentHeight, cornerRadius);
        ctx.stroke();
        
        // Text styling
        ctx.fillStyle = '#333';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Brand name (large)
        ctx.font = 'bold 48px Inter, Arial, sans-serif';
        ctx.fillText(brand || 'AUTHENTIC', canvas.width / 2, canvas.height / 2 - 60);
        
        // Product name
        ctx.font = '28px Inter, Arial, sans-serif';
        ctx.fillStyle = '#555';
        ctx.fillText(productName || 'Product', canvas.width / 2, canvas.height / 2 - 10);
        
        // Product type (if provided)
        if (productType) {
            ctx.font = '20px Inter, Arial, sans-serif';
            ctx.fillStyle = '#777';
            ctx.fillText(productType, canvas.width / 2, canvas.height / 2 + 25);
        }
        
        // Authenticity badge
        ctx.font = 'bold 22px Inter, Arial, sans-serif';
        ctx.fillStyle = '#667eea';
        ctx.fillText('🔒 VERIFIED AUTHENTIC', canvas.width / 2, canvas.height / 2 + 70);
        
        // Bottom text
        ctx.font = '14px Inter, Arial, sans-serif';
        ctx.fillStyle = '#999';
        ctx.fillText('Blockchain Protected', canvas.width / 2, canvas.height / 2 + 100);
        
        return canvas;
    }
    
    /**
     * Helper function to draw rounded rectangle
     */
    function roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
    
    // ============================================
    // STEGANOGRAPHY FUNCTIONS
    // ============================================
    
    /**
     * Embed text into image using LSB steganography
     */
    function embedText(canvas, text) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Add delimiter to mark end of message
        const message = text + '\0';
        
        // Convert message to binary
        let binaryMessage = '';
        for (let i = 0; i < message.length; i++) {
            const binary = message.charCodeAt(i).toString(2).padStart(8, '0');
            binaryMessage += binary;
        }
        
        console.log('📝 Embedding message:', text);
        console.log('📊 Binary length:', binaryMessage.length, 'bits');
        console.log('💾 Image capacity:', Math.floor(data.length / 4) * 3, 'bits');
        
        // Check capacity
        const maxCapacity = Math.floor(data.length / 4) * 3;
        if (binaryMessage.length > maxCapacity) {
            throw new Error('Message too long for this image!');
        }
        
        // Embed message in LSB of RGB channels (skip alpha)
        let messageIndex = 0;
        for (let i = 0; i < data.length && messageIndex < binaryMessage.length; i++) {
            if (i % 4 !== 3) { // Skip alpha channel
                // Set LSB to message bit
                data[i] = (data[i] & 0xFE) | parseInt(binaryMessage[messageIndex]);
                messageIndex++;
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
        console.log('✅ Message embedded successfully!');
        return canvas;
    }
    
    /**
     * Extract text from image using LSB steganography
     */
    function extractText(canvas) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Extract bits from LSB
        let binaryMessage = '';
        for (let i = 0; i < data.length; i++) {
            if (i % 4 !== 3) { // Skip alpha channel
                binaryMessage += (data[i] & 1).toString();
            }
        }
        
        // Convert binary to text
        let message = '';
        for (let i = 0; i < binaryMessage.length; i += 8) {
            const byte = binaryMessage.substr(i, 8);
            const charCode = parseInt(byte, 2);
            
            // Stop at null terminator
            if (charCode === 0) break;
            
            message += String.fromCharCode(charCode);
        }
        
        console.log('📤 Extracted message:', message);
        return message;
    }
    
    // ============================================
    // HIGH-LEVEL API FUNCTIONS
    // ============================================
    
    /**
     * Generate steganographic image with authenticated serial number
     * @param {Object} productData - { brand, productName, productType, serialNumber }
     * @param {HTMLImageElement|null} aiGeneratedImage - Optional AI-generated base image
     * @returns {Promise<HTMLCanvasElement>} Canvas with steganographic data
     */
    async function generateStegoImage(productData, aiGeneratedImage = null) {
        try {
            // 1. Get base image (AI-generated or fallback)
            let baseCanvas;
            
            if (aiGeneratedImage) {
                // Use AI-generated image
                baseCanvas = document.createElement('canvas');
                baseCanvas.width = CONFIG.IMAGE_SIZE;
                baseCanvas.height = CONFIG.IMAGE_SIZE;
                const ctx = baseCanvas.getContext('2d', { alpha: true });
                // Clear canvas to ensure transparency (removes white background)
                ctx.clearRect(0, 0, CONFIG.IMAGE_SIZE, CONFIG.IMAGE_SIZE);
                ctx.drawImage(aiGeneratedImage, 0, 0, CONFIG.IMAGE_SIZE, CONFIG.IMAGE_SIZE);
            } else {
                // Fallback to generated image
                baseCanvas = generateBaseImage(
                    productData.brand,
                    productData.productName,
                    productData.productType
                );
            }
            
            // 2. Generate HMAC signature
            const signature = await generateHMAC(productData.serialNumber, CONFIG.SECRET_KEY);
            console.log('🔐 Generated signature for:', productData.serialNumber);
            
            // 3. Create authenticated message
            const authenticatedMessage = `${productData.serialNumber}|${signature}`;
            
            // 4. Embed into image
            const stegoCanvas = embedText(baseCanvas, authenticatedMessage);
            
            return stegoCanvas;
            
        } catch (error) {
            console.error('❌ Error generating stego image:', error);
            throw error;
        }
    }
    
    /**
     * Verify and extract serial number from steganographic image
     * @param {File|HTMLImageElement} imageSource - Image file or element
     * @returns {Promise<Object>} { valid: boolean, serialNumber: string|null, error: string|null }
     */
    async function verifyStegoImage(imageSource) {
        try {
            // 1. Load image to canvas
            const canvas = await imageToCanvas(imageSource);
            
            // 2. Extract hidden data
            const extractedData = extractText(canvas);
            
            if (!extractedData) {
                return {
                    valid: false,
                    serialNumber: null,
                    error: 'No hidden data found in image'
                };
            }
            
            // 3. Parse authenticated message
            const parts = extractedData.split('|');
            
            if (parts.length !== 2) {
                return {
                    valid: false,
                    serialNumber: null,
                    error: 'Image not authenticated - missing signature'
                };
            }
            
            const serialNumber = parts[0];
            const signature = parts[1];
            
            // 4. Verify HMAC signature
            const isValid = await verifyHMAC(serialNumber, signature, CONFIG.SECRET_KEY);
            
            if (!isValid) {
                return {
                    valid: false,
                    serialNumber: null,
                    error: 'Invalid signature - image may be fake or tampered'
                };
            }
            
            // 5. Success!
            return {
                valid: true,
                serialNumber: serialNumber,
                error: null
            };
            
        } catch (error) {
            console.error('❌ Error verifying stego image:', error);
            return {
                valid: false,
                serialNumber: null,
                error: error.message
            };
        }
    }
    
    /**
     * Convert image source to canvas
     */
    function imageToCanvas(imageSource) {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d', { alpha: true });
            
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            
            img.onload = function() {
                canvas.width = img.width;
                canvas.height = img.height;
                // Clear canvas to ensure transparency (removes white background)
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0);
                resolve(canvas);
            };
            
            img.onerror = function() {
                reject(new Error('Failed to load image'));
            };
            
            // Handle different input types
            if (imageSource instanceof File) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    img.src = e.target.result;
                };
                reader.onerror = function() {
                    reject(new Error('Failed to read file'));
                };
                reader.readAsDataURL(imageSource);
            } else if (typeof imageSource === 'string') {
                img.src = imageSource;
            } else if (imageSource instanceof HTMLImageElement) {
                img.src = imageSource.src;
            } else if (imageSource instanceof HTMLCanvasElement) {
                resolve(imageSource);
            } else {
                reject(new Error('Invalid image source type'));
            }
        });
    }
    
    /**
     * Download canvas as PNG file
     */
    function downloadCanvas(canvas, filename) {
        canvas.toBlob(function(blob) {
            const link = document.createElement('a');
            link.download = filename;
            link.href = URL.createObjectURL(blob);
            link.click();
            URL.revokeObjectURL(link.href);
        }, CONFIG.IMAGE_FORMAT);
    }
    
    // ============================================
    // PUBLIC API
    // ============================================
    
    return {
        // Configuration
        CONFIG: CONFIG,
        
        // High-level API (recommended)
        generateStegoImage: generateStegoImage,
        verifyStegoImage: verifyStegoImage,
        downloadCanvas: downloadCanvas,
        
        // Low-level API (for advanced use)
        generateBaseImage: generateBaseImage,
        embedText: embedText,
        extractText: extractText,
        generateHMAC: generateHMAC,
        verifyHMAC: verifyHMAC,
        imageToCanvas: imageToCanvas,
    };
    
})();

// Make it available globally
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SteganographyHelper;
}
