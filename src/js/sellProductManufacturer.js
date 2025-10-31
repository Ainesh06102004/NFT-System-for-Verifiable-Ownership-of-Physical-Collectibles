AppSellManufacturer = {

    web3Provider: null,
    contracts: {},

    init: async function() {
        return await AppSellManufacturer.initWeb3();
    },

    initWeb3: async function() {
        if(window.ethereum) {
            AppSellManufacturer.web3Provider=window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
            } catch (error) {
                console.error("User denied account access");
            }
        } else if(window.web3) {
            AppSellManufacturer.web3Provider=window.web3.currentProvider;
        } else {
            AppSellManufacturer.web3Provider=new Web3.providers.HttpProvider('http://localhost:7545');
        }

        web3 = new Web3(AppSellManufacturer.web3Provider);
        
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
        
        return AppSellManufacturer.initContract();
    },

    initContract: function() {

        $.getJSON('product.json',function(data){

            var productArtifact=data;
            AppSellManufacturer.contracts.product=TruffleContract(productArtifact);
            AppSellManufacturer.contracts.product.setProvider(AppSellManufacturer.web3Provider);
        });

        return AppSellManufacturer.bindEvents();
    },

    bindEvents: function() {
        // Remove any existing handlers first to prevent duplicate transactions
        $(document).off('click','.btn-sell-manufacturer',AppSellManufacturer.manufacturerSellProduct);
        // Then bind the new handler
        $(document).on('click','.btn-sell-manufacturer',AppSellManufacturer.manufacturerSellProduct);
    },

    manufacturerSellProduct: function(event) {
        event.preventDefault();

        var productInstance;

        var productSN = document.getElementById('sellProductSN').value;
        var sellerCode = document.getElementById('sellerCode').value;
 
        // Console log sale details
        console.log('=== MANUFACTURER SELL PRODUCT ===');
        console.log('Product Serial Number:', productSN);
        console.log('Seller Code:', sellerCode);
        console.log('================================');

        ToastHelper.info('Processing sale to seller... Please wait.');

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

            AppSellManufacturer.contracts.product.deployed().then(function(instance){
                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.manufacturerSellProduct(web3.utils.asciiToHex(productSN),web3.utils.asciiToHex(sellerCode), {from:account});
             }).then(function(result){
                console.log('✅ Transaction Successful!');
                console.log('Transaction Hash:', result.tx);
                console.log('Block Number:', result.receipt.blockNumber);
                console.log('Gas Used:', result.receipt.gasUsed.toString());
                console.log('Full Result:', result);

                ToastHelper.success(`Product ${productSN} sold to seller ${sellerCode}! Page will reload.`);
                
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

$(function() {
    AppSellManufacturer.init();
});