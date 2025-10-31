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

        $(document).on('click','.btn-register',App.getData);
    },

    getData:function(event) {
        event.preventDefault();
        var manufacturerCode = document.getElementById('manufacturerCode').value;

        // Console log query details
        console.log('=== QUERY SELLERS LIST ===');
        console.log('Manufacturer Code:', manufacturerCode);
        console.log('=========================');

        ToastHelper.info('Fetching sellers... Please wait.');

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

            App.contracts.product.deployed().then(function(instance){

                productInstance=instance;
                console.log('Contract Instance:', productInstance.address);
                return productInstance.querySellersList(web3.utils.asciiToHex(manufacturerCode),{from:account});

            }).then(function(result){
                console.log('✅ Query Successful!');
                console.log('Raw Result:', result);
                
                var sellerId=[];
                var sellerName=[];
                var sellerBrand=[];
                var sellerCode=[];
                var sellerNum=[];
                var sellerManager=[];
                var sellerAddress=[];
                // console.log(result);
                
                for(var k=0;k<result[0].length;k++){
                    sellerId[k]=result[0][k];
                }

                for(var k=0;k<result[1].length;k++){
                    sellerName[k]=web3.utils.hexToAscii(result[1][k]);

                }

                for(var k=0;k<result[2].length;k++){
                    sellerBrand[k]=web3.utils.hexToAscii(result[2][k]);
                }

                for(var k=0;k<result[3].length;k++){
                    sellerCode[k]=web3.utils.hexToAscii(result[3][k]);
                }

                for(var k=0;k<result[4].length;k++){
                    sellerNum[k]=result[4][k];
                }

                for(var k=0;k<result[5].length;k++){
                    sellerManager[k]=web3.utils.hexToAscii(result[5][k]);
                }

                for(var k=0;k<result[6].length;k++){
                    sellerAddress[k]=web3.utils.hexToAscii(result[6][k]);
                }
                

                var t= "";
                document.getElementById('logdata').innerHTML = t;
                for(var i=0;i<result[0].length;i++) {
                    var temptr = "<td>"+sellerNum[i]+"</td>";
                    if(temptr === "<td>0</td>"){
                        break;
                    }
                    var tr="<tr>";
                    tr+="<td>"+sellerId[i]+"</td>";
                    tr+="<td>"+sellerName[i]+"</td>";
                    tr+="<td>"+sellerBrand[i]+"</td>";
                    tr+="<td>"+sellerCode[i]+"</td>";
                    tr+="<td>"+sellerNum[i]+"</td>";
                    tr+="<td>"+sellerManager[i]+"</td>";
                    tr+="<td>"+sellerAddress[i]+"</td>";
                    tr+="</tr>";
                    t+=tr;

                }
                document.getElementById('logdata').innerHTML += t;
                document.getElementById('add').innerHTML=account;

                const sellerCount = result[0].length;
                console.log(`Found ${sellerCount} seller(s) for manufacturer ${manufacturerCode}`);
                ToastHelper.success(`Found ${sellerCount} seller(s) for manufacturer ${manufacturerCode}`);

           }).catch(function(err){
               console.error('❌ Query Failed:', err.message);
               console.error('Full Error:', err);
               ToastHelper.error(`Failed to query sellers: ${err.message}`);
           })
        })
    }
};

$(function() {
    $(window).load(function() {
        App.init();
    })
})