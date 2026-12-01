/* Injected EVM account access only. No signing, chain switching, or transactions.
 * Discovery: https://eips.ethereum.org/EIPS/eip-6963
 * Provider events: https://eips.ethereum.org/EIPS/eip-1193
 */
(function(root){
 'use strict';
 const KEY='axiora.wallet.provider.v1';
 function createController({host=root,storage=root.localStorage}={}){
  const entries=[],listeners=new Set(),restores=new Set();let active=null,address=null,pending=null,revision=0,cleanup=()=>{},remembered=null;
  try{remembered=storage.getItem(KEY);}catch{}
  const emit=()=>{for(const fn of listeners)fn();};
  const account=accounts=>Array.isArray(accounts)&&typeof accounts[0]==='string'&&/^0x[0-9a-f]{40}$/i.test(accounts[0])?accounts[0]:null;
  const save=key=>{remembered=key;try{if(key)storage.setItem(KEY,key);else storage.removeItem(KEY);}catch{}};
  function detach(){cleanup();cleanup=()=>{};}
  function disconnect(){revision++;pending=null;detach();active=null;address=null;save(null);emit();}
  function bind(entry){
   detach();active=entry;
   const changed=accounts=>{if(active!==entry)return;revision++;address=account(accounts);if(!address){disconnect();return;}emit();};
   const ended=()=>{if(active===entry)disconnect();};
   entry.provider.on?.('accountsChanged',changed);entry.provider.on?.('disconnect',ended);
   cleanup=()=>{entry.provider.removeListener?.('accountsChanged',changed);entry.provider.removeListener?.('disconnect',ended);};
  }
  async function restore(entry){
   if(remembered!==entry.key||active||pending||restores.has(entry.provider))return;
   restores.add(entry.provider);const ticket=revision;
   try{const accounts=await entry.provider.request({method:'eth_accounts'});if(ticket!==revision||active||pending||remembered!==entry.key)return;const next=account(accounts);if(!next)return;bind(entry);address=next;emit();}catch{}
  }
  function register(provider,info={}){
   if(!provider||typeof provider.request!=='function')return;
   const existing=entries.find(e=>e.provider===provider);
   if(existing){if(typeof info.rdns==='string'&&info.rdns.length<=256){const oldKey=existing.key;existing.key=info.rdns;existing.name=typeof info.name==='string'?info.name.slice(0,80):existing.name;if(remembered===oldKey)save(existing.key);}restore(existing);return existing;}
   const isPhantom=provider.isPhantom===true,isMetaMask=provider.isMetaMask===true&&!isPhantom&&!provider.isRabby&&!provider.isCoinbaseWallet&&!provider.isBraveWallet;
   const name=typeof info.name==='string'?info.name.slice(0,80):isPhantom?'Phantom':provider.isRabby?'Rabby':provider.isCoinbaseWallet?'Coinbase Wallet':provider.isBraveWallet?'Brave Wallet':isMetaMask?'MetaMask':'Browser wallet';
   const key=typeof info.rdns==='string'&&info.rdns.length<=256?info.rdns:isPhantom?'app.phantom':isMetaMask?'io.metamask':'injected:'+name+':'+entries.length;
   const entry={provider,key,name};entries.push(entry);emit();restore(entry);return entry;
  }
  function refresh(){
   if(host.phantom?.ethereum)register(host.phantom.ethereum,{rdns:'app.phantom',name:'Phantom'});
   const injected=host.ethereum?.providers;if(Array.isArray(injected)){for(const p of injected)register(p);}else if(host.ethereum)register(host.ethereum);
   if(host.dispatchEvent&&host.Event)host.dispatchEvent(new host.Event('eip6963:requestProvider'));
   return entries.slice();
  }
  host.addEventListener?.('eip6963:announceProvider',event=>{const detail=event.detail;if(detail&&typeof detail.info?.rdns==='string'&&typeof detail.info?.name==='string')register(detail.provider,detail.info);});
  function find(kind){refresh();if(kind==='MetaMask')return entries.find(e=>e.key==='io.metamask')??entries.find(e=>e.provider.isMetaMask&&!e.provider.isPhantom&&!e.provider.isRabby&&!e.provider.isBraveWallet&&!e.provider.isCoinbaseWallet);if(kind==='Phantom')return entries.find(e=>e.key==='app.phantom'||e.provider.isPhantom);return entries.find(e=>e===kind);}
  async function connect(kind){
   if(pending)throw Error('A wallet request is already open. Complete it in your wallet first.');
   const entry=find(kind);if(!entry)throw Error(typeof kind==='string'?`${kind} is not available. Install or enable its Ethereum wallet provider, then try again.`:'This wallet is no longer available.');
   const ticket=++revision;pending=ticket;
   try{const accounts=await entry.provider.request({method:'eth_requestAccounts'});if(ticket!==revision)throw Object.assign(Error('Wallet request cancelled.'),{code:4999});const next=account(accounts);if(!next)throw Error('The wallet did not return a valid Ethereum account.');bind(entry);address=next;save(entry.key);emit();return address;}
   catch(error){if(error.code===4001)throw Error('Connection declined. Choose a wallet to try again.');if(error.code===-32002)throw Error('A connection request is already open in your wallet.');throw error;}
   finally{if(pending===ticket)pending=null;}
  }
  refresh();host.addEventListener?.('ethereum#initialized',refresh,{once:true});
  return {connect,disconnect,refresh,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},cancelPending(){if(pending){revision++;pending=null;}},get address(){return address;},get provider(){return active?.provider??null;},get connecting(){return pending!==null;},get providers(){return entries.slice();}};
 }
 root.AxioraWallet={createController,KEY};
})(globalThis);
