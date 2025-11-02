App = {

    web3Provider: null,
    contracts: {},

    init: async function() {
        return await App.initWeb3();
    },

    initWeb3: async function() {
        if(window.ethereum) {
            App.web3Provider=window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
            } catch (error) {
                console.error("User denied account access");
            }
        } else if(window.web3) {
            App.web3Provider=window.web3.currentProvider;
        } else {
            App.web3Provider=new Web3.providers.HttpProvider('http://localhost:7545');
        }

        web3 = new Web3(App.web3Provider);
        
        // Ensure web3.utils is available - create it manually if needed
        if(!web3.utils || typeof web3.utils.asciiToHex === 'undefined') {
            console.log('Initializing web3.utils manually');
            web3.utils = {
                asciiToHex: function(str) {
                    let hex = '';
                    for(let i = 0; i < str.length; i++) {
                        hex += str.charCodeAt(i).toString(16).padStart(2, '0');
                    }
                    return '0x' + hex;
                },
                hexToAscii: function(hex) {
                    hex = hex.toString().replace(/^0x/, '');
                    let str = '';
                    for(let i = 0; i < hex.length; i += 2) {
                        const code = parseInt(hex.substr(i, 2), 16);
                        if(code !== 0) str += String.fromCharCode(code);
                    }
                    return str;
                }
            };
        }
        
        return App.initContract();
    },

    initContract: function() {

        $.getJSON('product.json',function(data){

            var productArtifact=data;
            App.contracts.product=TruffleContract(productArtifact);
            App.contracts.product.setProvider(App.web3Provider);
        });

        return App.bindEvents();
    },

    bindEvents: function() {
        // Remove any existing handlers first to prevent duplicate transactions
        $(document).off('click','.btn-register',App.registerProduct);
        // Then bind the new handler
        $(document).on('click','.btn-register',App.registerProduct);
    },

    registerProduct: function(event) {
        if (event) {
            event.preventDefault();
        }

        var productInstance;

        var manufacturerID = document.getElementById('manufacturerID').value;
        var productName = document.getElementById('productName').value;
        var productSN = document.getElementById('productSN').value;
        var productBrand = document.getElementById('productBrand').value;
        var productPrice = document.getElementById('productPrice').value;

        // Validate inputs
        if (!manufacturerID || !productName || !productSN || !productBrand || !productPrice) {
            ToastHelper.error('Please fill in all fields before submitting.');
            return;
        }

        // Console log input details
        console.log('=== ADD PRODUCT REQUEST ===');
        console.log('Manufacturer ID:', manufacturerID);
        console.log('Product Name:', productName);
        console.log('Product Serial Number:', productSN);
        console.log('Product Brand:', productBrand);
        console.log('Product Price:', productPrice);
        console.log('========================');

        // Show loading toast
        ToastHelper.info('Processing... Please wait for transaction confirmation.');

        //window.ethereum.enable();
        web3.eth.getAccounts(function(error,accounts){

            if(error) {
                console.error('❌ Error getting accounts:', error);
                ToastHelper.error('Failed to get account. Please connect MetaMask.');
                return;
            }

            console.log('Connected Accounts:', accounts);
            var account=accounts[0];
            console.log('Using Account:', account);

            App.contracts.product.deployed().then(function(instance){
                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.addProduct(web3.utils.asciiToHex(manufacturerID),web3.utils.asciiToHex(productName), web3.utils.asciiToHex(productSN), web3.utils.asciiToHex(productBrand), productPrice, {from:account});
             }).then(function(result){
                console.log('✅ Transaction Successful!');
                console.log('Transaction Hash:', result.tx);
                console.log('Block Number:', result.receipt.blockNumber);
                console.log('Gas Used:', result.receipt.gasUsed.toString());
                console.log('Full Result:', result);

                // Show success toast
                ToastHelper.success(`Product "${productName}" added successfully! TX: ${result.tx.substring(0, 10)}...`);

                // Generate steganographic image with product data
                generateStegoImageForProduct({
                    brand: productBrand,
                    productName: productName,
                    serialNumber: productSN
                });

                // Clear form fields
                document.getElementById('manufacturerID').value='';
                document.getElementById('productName').value='';
                document.getElementById('productSN').value='';
                document.getElementById('productBrand').value='';
                document.getElementById('productPrice').value='';

            }).catch(function(err){
                console.error('❌ Transaction Failed:', err.message);
                console.error('Full Error:', err);
                ToastHelper.error(`Failed to add product: ${err.message}`);
            });
        });
    }



};

// Initialize only if not already initialized (to prevent double initialization)
$(function() {
    if (!App._initialized) {
        console.log('jQuery ready, initializing App...');
        App._initialized = true;
        App.init();
    }
});


// ============================================
// STEGANOGRAPHIC IMAGE GENERATION
// ============================================

const GEMINI_BACKEND_URL = 'http://localhost:3002/api/generate-image';

/**
 * Generate AI image with steganography for product authentication
 */
async function generateStegoImageForProduct(productData) {
    console.log('[STEGO] Starting image generation for:', productData.serialNumber);
    
    // Check which page we're on
    const isModalPage = document.getElementById('stegoImageSection') !== null;
    const isStandalonePage = document.getElementById('stego-section') !== null;
    
    if (!isModalPage && !isStandalonePage) {
        console.log('[STEGO] No display element found, skipping image generation');
        return;
    }
    
    try {
        // Show loading state
        if (isStandalonePage) {
            document.getElementById('stego-section').style.display = 'block';
            document.getElementById('image-loading').style.display = 'block';
            document.getElementById('image-display').style.display = 'none';
            document.getElementById('stego-section').scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (isModalPage) {
            document.getElementById('stegoImageSection').style.display = 'block';
            document.getElementById('modal-image-loading').style.display = 'block';
            document.getElementById('modal-image-display').style.display = 'none';
        }
        
        let baseCanvas;
        
        // Try to generate with Gemini AI
        try {
            updateLoadingText('🎨 Generating AI image with Gemini...');
            updateLoadingText('Generating AI image with Gemini...');
            console.log('[STEGO] Calling Gemini API...');
            
            const response = await fetch(GEMINI_BACKEND_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    brand: productData.brand,
                    productName: productData.productName,
                    productType: ''
                })
            });
            
            if (!response.ok) {
                throw new Error(`Gemini API failed: ${response.status}`);
            }
            
            const data = await response.json();
            if (!data.success || !data.image) {
                throw new Error('No image data received from Gemini');
            }
            
            console.log('[STEGO] Gemini image received, converting to canvas...');
            updateLoadingText('🖼️ Processing AI image...');
            baseCanvas = await base64ToCanvas(data.image);
            console.log('[STEGO] Using Gemini-generated image');
            
        } catch (geminiError) {
            console.log('[STEGO] Gemini failed, using fallback:', geminiError.message);
            updateLoadingText('⚠️ Using fallback image generation...');
            ToastHelper.warning('Using fallback image (Gemini unavailable)');
            
            // Fallback to canvas-generated image
            baseCanvas = SteganographyHelper.generateBaseImage(
                productData.brand,
                productData.productName,
                ''
            );
        }
        
        // Generate HMAC signature
        updateLoadingText('🔐 Generating security signature...');
        console.log('[STEGO] Generating HMAC signature...');
        const signature = await SteganographyHelper.generateHMAC(
            productData.serialNumber, 
            SteganographyHelper.CONFIG.SECRET_KEY
        );
        
        // Create authenticated message
        const authenticatedMessage = `${productData.serialNumber}|${signature}`;
        console.log('[STEGO] Authenticated message created:', authenticatedMessage.substring(0, 50) + '...');
        
        // Embed into image
        updateLoadingText('📝 Embedding data into image...');
        console.log('[STEGO] Embedding steganographic data...');
        const stegoCanvas = SteganographyHelper.embedText(baseCanvas, authenticatedMessage);
        
        // Display the image
        updateLoadingText('✨ Finalizing...');
        
        if (isStandalonePage) {
            const outputCanvas = document.getElementById('productCanvas');
            // Set canvas size to match the stegoCanvas exactly (no scaling)
            outputCanvas.width = stegoCanvas.width;
            outputCanvas.height = stegoCanvas.height;
            const ctx = outputCanvas.getContext('2d', { alpha: true });
            // Clear with transparency
            ctx.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
            // Draw image at exact size (no scaling)
            ctx.drawImage(stegoCanvas, 0, 0, stegoCanvas.width, stegoCanvas.height);
            
            document.getElementById('image-loading').style.display = 'none';
            document.getElementById('image-display').style.display = 'block';
        }
        
        if (isModalPage) {
            const modalCanvas = document.getElementById('modalProductCanvas');
            // Set canvas size to match the stegoCanvas exactly (no scaling)
            modalCanvas.width = stegoCanvas.width;
            modalCanvas.height = stegoCanvas.height;
            const ctx = modalCanvas.getContext('2d', { alpha: true });
            // Clear with transparency
            ctx.clearRect(0, 0, modalCanvas.width, modalCanvas.height);
            // Draw image at exact size (no scaling)
            ctx.drawImage(stegoCanvas, 0, 0, stegoCanvas.width, stegoCanvas.height);
            
            document.getElementById('modal-image-loading').style.display = 'none';
            document.getElementById('modal-image-display').style.display = 'block';
        }
        
        console.log('[STEGO] ✅ Image generation complete!');
        ToastHelper.success('🎨 Product sticker generated successfully!');
        
    } catch (error) {
        console.error('[STEGO] ❌ Error:', error);
        ToastHelper.error(`Failed to generate image: ${error.message}`);
        
        // Hide loading states
        if (isStandalonePage) {
            document.getElementById('image-loading').style.display = 'none';
        }
        if (isModalPage) {
            document.getElementById('modal-image-loading').style.display = 'none';
        }
    }
}

/**
 * Update loading text
 */
function updateLoadingText(text) {
    const loadingText = document.getElementById('loading-text');
    const modalLoadingText = document.getElementById('modal-loading-text');
    if (loadingText) loadingText.textContent = text;
    if (modalLoadingText) modalLoadingText.textContent = text;
}

/**
 * Convert base64 to canvas
 */
async function base64ToCanvas(base64Data) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d', { alpha: true });
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            resolve(canvas);
        };
        img.onerror = reject;
        img.src = `data:image/png;base64,${base64Data}`;
    });
}

