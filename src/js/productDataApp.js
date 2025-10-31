AppProductData = {
    web3Provider: null,
    contracts: {},

    init: async function() {
        return await AppProductData.initWeb3();
    },

    initWeb3: async function() {
        if(window.ethereum) {
            AppProductData.web3Provider=window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
            } catch (error) {
                console.error("User denied account access");
            }
        } else if(window.web3) {
            AppProductData.web3Provider=window.web3.currentProvider;
        } else {
            AppProductData.web3Provider=new Web3.providers.HttpProvider('http://localhost:7545');
        }

        web3 = new Web3(AppProductData.web3Provider);
        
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
        
        return AppProductData.initContract();
    },

    initContract: function() {

        $.getJSON('product.json',function(data){

            var productArtifact=data;
            AppProductData.contracts.product=TruffleContract(productArtifact);
            AppProductData.contracts.product.setProvider(AppProductData.web3Provider);
        });

        return AppProductData.bindEvents();
    },

    bindEvents: function() {

        $(document).on('click','.btn-query-products',AppProductData.queryProductsList);
    },

    queryProductsList:function(event) {
        event.preventDefault();
        var sellerCode = document.getElementById('querySellerCode').value;

        // Console log query details
        console.log('=== QUERY PRODUCTS LIST ===');
        console.log('Seller Code:', sellerCode);
        console.log('==========================');

        ToastHelper.info('Fetching products... Please wait.');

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

            AppProductData.contracts.product.deployed().then(function(instance){

                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.queryProductsList(web3.utils.asciiToHex(sellerCode),{from:account});

            }).then(function(result){
                console.log('✅ Query Successful!');
                console.log('Raw Result:', result);
                
                //console.log()
                var productIds=[];
                var productSNs=[];
                var productNames=[];
                var productBrands=[];
                var productPrices=[];
                var productStatus=[];

                // console.log(result);
                
                for(var k=0;k<result[0].length;k++){
                    productIds[k]=result[0][k];
                }

                for(var k=0;k<result[1].length;k++){
                    productSNs[k]=web3.utils.hexToAscii(result[1][k]);

                }

                for(var k=0;k<result[2].length;k++){
                    productNames[k]=web3.utils.hexToAscii(result[2][k]);
                }

                for(var k=0;k<result[3].length;k++){
                    productBrands[k]=web3.utils.hexToAscii(result[3][k]);
                }

                for(var k=0;k<result[4].length;k++){
                    productPrices[k]=result[4][k];
                }

                for(var k=0;k<result[5].length;k++){
                    productStatus[k]=web3.utils.hexToAscii(result[5][k]);
                }

                var t= "";
                document.getElementById('logdata').innerHTML = t;
                for(var i=0;i<result[0].length;i++) {
                    var temptr = "<td>"+productPrices[i]+"</td>";
                    if(temptr === "<td>0</td>"){
                        break;
                    }

                    var tr="<tr>";
                    tr+="<td>"+productIds[i]+"</td>";
                    tr+="<td>"+productSNs[i]+"</td>";
                    tr+="<td>"+productNames[i]+"</td>";
                    tr+="<td>"+productBrands[i]+"</td>";
                    tr+="<td>"+productPrices[i]+"</td>";
                    tr+="<td>"+productStatus[i]+"</td>";
                    tr+="</tr>";
                    t+=tr;

                }
                document.getElementById('logdata').innerHTML += t;
                document.getElementById('add').innerHTML=account;

                const productCount = result[0].length;
                console.log(`Found ${productCount} product(s) for seller ${sellerCode}`);
                ToastHelper.success(`Found ${productCount} product(s) for seller ${sellerCode}`);

           }).catch(function(err){
               console.error('❌ Query Failed:', err.message);
               console.error('Full Error:', err);
               ToastHelper.error(`Failed to query products: ${err.message}`);
           })
        })
    }
};

$(function() {
    $(window).load(function() {
        AppProductData.init();
    })
})
