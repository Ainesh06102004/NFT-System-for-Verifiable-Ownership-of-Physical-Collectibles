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

        $(document).on('click','.btn-register',App.registerProduct);
    },

    registerProduct: function(event) {
        event.preventDefault();

        var productInstance;

        var manufacturerID = document.getElementById('manufacturerID').value;
        var productName = document.getElementById('productName').value;
        var productSN = document.getElementById('productSN').value;
        var productBrand = document.getElementById('productBrand').value;
        var productPrice = document.getElementById('productPrice').value;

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

$(function() {

    $(window).load(function() {
        App.init();
    })
})

