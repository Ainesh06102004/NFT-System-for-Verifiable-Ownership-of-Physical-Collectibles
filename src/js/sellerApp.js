AppSeller = {

    web3Provider: null,
    contracts: {},

    init: async function() {
        return await AppSeller.initWeb3();
    },

    initWeb3: async function() {
        if(window.ethereum) {
            AppSeller.web3Provider=window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
            } catch (error) {
                console.error("User denied account access");
            }
        } else if(window.web3) {
            AppSeller.web3Provider=window.web3.currentProvider;
        } else {
            AppSeller.web3Provider=new Web3.providers.HttpProvider('http://localhost:7545');
        }

        web3 = new Web3(AppSeller.web3Provider);
        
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
        
        return AppSeller.initContract();
    },

    initContract: function() {

        $.getJSON('product.json',function(data){

            var productArtifact=data;
            AppSeller.contracts.product=TruffleContract(productArtifact);
            AppSeller.contracts.product.setProvider(AppSeller.web3Provider);
        });

        return AppSeller.bindEvents();
    },

    bindEvents: function() {
        // Remove any existing handlers first to prevent duplicate transactions
        $(document).off('click','.btn-register-seller',AppSeller.registerProduct);
        // Then bind the new handler
        $(document).on('click','.btn-register-seller',AppSeller.registerProduct);
    },

    registerProduct: function(event) {
        if (event) {
            event.preventDefault();
        }

        var productInstance;

        var sellerName = document.getElementById('SellerName').value;
        var sellerBrand = document.getElementById('SellerBrand').value;
        var sellerCode = document.getElementById('SellerCode').value;
        var sellerPhoneNumber = document.getElementById('SellerPhoneNumber').value;
        var sellerManager = document.getElementById('SellerManager').value;
        var sellerAddress = document.getElementById('SellerAddress').value;
        var ManufacturerId = document.getElementById('ManufacturerId').value;
       
        // Console log seller details
        console.log('=== ADD SELLER REQUEST ===');
        console.log('Manufacturer ID:', ManufacturerId);
        console.log('Seller Name:', sellerName);
        console.log('Seller Brand:', sellerBrand);
        console.log('Seller Code:', sellerCode);
        console.log('Seller Phone:', sellerPhoneNumber);
        console.log('Seller Manager:', sellerManager);
        console.log('Seller Address:', sellerAddress);
        console.log('========================');

        ToastHelper.info('Adding seller... Please wait for transaction confirmation.');
        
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

            AppSeller.contracts.product.deployed().then(function(instance){
                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.addSeller(web3.utils.asciiToHex(ManufacturerId),web3.utils.asciiToHex(sellerName),web3.utils.asciiToHex(sellerBrand), web3.utils.asciiToHex(sellerCode), sellerPhoneNumber, web3.utils.asciiToHex(sellerManager), web3.utils.asciiToHex(sellerAddress), {from:account});
             }).then(function(result){
                console.log('✅ Transaction Successful!');
                console.log('Transaction Hash:', result.tx);
                console.log('Block Number:', result.receipt.blockNumber);
                console.log('Gas Used:', result.receipt.gasUsed.toString());
                console.log('Full Result:', result);

                ToastHelper.success(`Seller "${sellerName}" added successfully! Page will reload.`);
                
                setTimeout(() => {
                    window.location.reload();
                }, 2000);

            }).catch(function(err){
                console.error('❌ Transaction Failed:', err.message);
                console.error('Full Error:', err);
                ToastHelper.error(`Failed to add seller: ${err.message}`);
            });
        });
    }
};

// Initialize only if not already initialized (to prevent double initialization)
$(function() {
    if (!AppSeller._initialized) {
        console.log('jQuery ready, initializing AppSeller...');
        AppSeller._initialized = true;
        AppSeller.init();
    }
});