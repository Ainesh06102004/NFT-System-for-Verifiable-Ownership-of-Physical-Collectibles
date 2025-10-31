AppVerify = {
    web3Provider: null,
    contracts: {},

    init: async function() {
        return await AppVerify.initWeb3();
    },

    initWeb3: async function() {
        if(window.ethereum) {
            AppVerify.web3Provider=window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
            } catch (error) {
                console.error("User denied account access");
            }
        } else if(window.web3) {
            AppVerify.web3Provider=window.web3.currentProvider;
        } else {
            AppVerify.web3Provider=new Web3.providers.HttpProvider('http://localhost:7545');
        }

        web3 = new Web3(AppVerify.web3Provider);
        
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
        
        return AppVerify.initContract();
    },

    initContract: function() {

        $.getJSON('product.json',function(data){

            var productArtifact=data;
            AppVerify.contracts.product=TruffleContract(productArtifact);
            AppVerify.contracts.product.setProvider(AppVerify.web3Provider);
        });

        return AppVerify.bindEvents();
    },

    bindEvents: function() {
        // Remove any existing handlers first to prevent duplicate transactions
        $(document).off('click','.btn-register',AppVerify.getData);
        // Then bind the new handler
        $(document).on('click','.btn-register',AppVerify.getData);
    },

    getData:function(event) {
        event.preventDefault();
        var productSN = document.getElementById('productSN').value;
        var consumerCode = document.getElementById('consumerCode').value;
        
        // Console log verification details
        console.log('=== VERIFY PRODUCT REQUEST ===');
        console.log('Product Serial Number:', productSN);
        console.log('Consumer Code:', consumerCode);
        console.log('============================');

        ToastHelper.info('Verifying product... Please wait.');

        var productInstance;
        //window.ethereum.enable();
        web3.eth.getAccounts(function(error,accounts){

            if(error) {
                console.error('❌ Error getting accounts:', error);
                ToastHelper.error('Failed to get account. Please connect MetaMask.');
                return;
            }

            var account=accounts[0];
            console.log('Using Account:', account);
            
            AppVerify.contracts.product.deployed().then(function(instance){

                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.verifyProduct(web3.utils.asciiToHex(productSN), web3.utils.asciiToHex(consumerCode),{from:account});

            }).then(function(result){
                
                console.log('✅ Verification Result:', result);

                var t= "";

                var tr="<tr>";
                if(result){
                    tr+="<td>"+ "Genuine Product."+"</td>";
                    console.log('✅ GENUINE PRODUCT!');
                    ToastHelper.success('✓ Product is GENUINE! This product belongs to the consumer.');
                }else{
                    tr+="<td>"+ "Fake Product."+"</td>";
                    console.log('❌ FAKE PRODUCT!');
                    ToastHelper.error('✗ WARNING: FAKE PRODUCT! This product does not belong to this consumer.');
                }
                tr+="</tr>";
                t+=tr;

                // Update result display if elements exist
                const logdataElem = document.getElementById('logdata');
                const addElem = document.getElementById('add');
                
                if (logdataElem) {
                    logdataElem.innerHTML = t;
                }
                if (addElem) {
                    addElem.innerHTML = account;
                }
           }).catch(function(err){
               console.error('❌ Verification Failed:', err.message);
               console.error('Full Error:', err);
               ToastHelper.error(`Verification failed: ${err.message}`);
           })
        })
    }
};

// Initialize only if not already initialized (to prevent double initialization)
$(function() {
    if (!AppVerify._initialized) {
        console.log('jQuery ready, initializing AppVerify...');
        AppVerify._initialized = true;
        AppVerify.init();
    }
});
