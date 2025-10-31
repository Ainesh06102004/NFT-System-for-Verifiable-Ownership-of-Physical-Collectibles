AppSellSeller = {

    web3Provider: null,
    contracts: {},

    init: async function() {
        return await AppSellSeller.initWeb3();
    },

    initWeb3: async function() {
        if(window.ethereum) {
            AppSellSeller.web3Provider=window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
            } catch (error) {
                console.error("User denied account access");
            }
        } else if(window.web3) {
            AppSellSeller.web3Provider=window.web3.currentProvider;
        } else {
            AppSellSeller.web3Provider=new Web3.providers.HttpProvider('http://localhost:7545');
        }

        web3 = new Web3(AppSellSeller.web3Provider);
        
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
        
        return AppSellSeller.initContract();
    },

    initContract: function() {

        $.getJSON('product.json',function(data){

            var productArtifact=data;
            AppSellSeller.contracts.product=TruffleContract(productArtifact);
            AppSellSeller.contracts.product.setProvider(AppSellSeller.web3Provider);
        });

        return AppSellSeller.bindEvents();
    },

    bindEvents: function() {
        // Remove any existing handlers first to prevent duplicate transactions
        $(document).off('click','.btn-register',AppSellSeller.sellerSellProduct);
        // Then bind the new handler
        $(document).on('click','.btn-register',AppSellSeller.sellerSellProduct);
    },

    sellerSellProduct: function(event) {
        if (event) {
            event.preventDefault();
        }

        var productInstance;

        var productSN = document.getElementById('sellProductSN').value;
        var consumerCode = document.getElementById('consumerCode').value;
 
        // Console log sale details
        console.log('=== SELLER SELL PRODUCT ===');
        console.log('Product Serial Number:', productSN);
        console.log('Consumer Code:', consumerCode);
        console.log('==========================');

        ToastHelper.info('Processing sale to consumer... Please wait.');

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

            AppSellSeller.contracts.product.deployed().then(function(instance){
                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.sellerSellProduct(web3.utils.asciiToHex(productSN),web3.utils.asciiToHex(consumerCode), {from:account});
             }).then(function(result){
                console.log('✅ Transaction Successful!');
                console.log('Transaction Hash:', result.tx);
                console.log('Block Number:', result.receipt.blockNumber);
                console.log('Gas Used:', result.receipt.gasUsed.toString());
                console.log('Full Result:', result);

                ToastHelper.success(`Product ${productSN} sold to consumer ${consumerCode}! Page will reload.`);
                
                setTimeout(() => {
                    window.location.reload();
                }, 2000);

            }).catch(function(err){
                console.error('❌ Transaction Failed:', err.message);
                console.error('Full Error:', err);
                ToastHelper.error(`Failed to sell product: ${err.message}`);
            });
        });
    }
};

// Initialize only if not already initialized (to prevent double initialization)
$(function() {
    if (!AppSellSeller._initialized) {
        console.log('jQuery ready, initializing AppSellSeller (Sell to Consumer)...');
        AppSellSeller._initialized = true;
        AppSellSeller.init();
    }
});