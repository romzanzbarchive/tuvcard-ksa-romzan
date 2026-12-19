// Browser-local IndexedDB. No cloud account or server required.
window.LocalCardDB = (() => {
  const DB_NAME = "SafetyCardStudioLocal";
  const STORE = "cards";
  function open() {
    return new Promise((resolve,reject) => {
      const req = indexedDB.open(DB_NAME,1);
      req.onupgradeneeded = () => {
        const db=req.result;
        if(!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE,{keyPath:"card_number"});
      };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
  }
  async function run(mode,fn) {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode), store=tx.objectStore(STORE);
      let result;
      try { result=fn(store); } catch(e){ reject(e); db.close(); return; }
      tx.oncomplete=()=>{db.close();resolve(result && result.result !== undefined ? result.result : result);};
      tx.onerror=()=>{db.close();reject(tx.error);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    });
  }
  async function put(card) { return run("readwrite",s=>s.put({...card,updated_at:new Date().toISOString()})); }
  async function getAll() {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,"readonly"),req=tx.objectStore(STORE).getAll();
      req.onsuccess=()=>resolve(req.result||[]);
      req.onerror=()=>reject(req.error);
      tx.oncomplete=()=>db.close();
    });
  }
  async function get(cardNo) {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,"readonly"),req=tx.objectStore(STORE).get(cardNo);
      req.onsuccess=()=>resolve(req.result||null);
      req.onerror=()=>reject(req.error);
      tx.oncomplete=()=>db.close();
    });
  }
  async function remove(cardNo){return run("readwrite",s=>s.delete(cardNo));}
  async function replaceAll(cards) {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,"readwrite"),s=tx.objectStore(STORE);
      s.clear(); cards.forEach(c=>s.put(c));
      tx.oncomplete=()=>{db.close();resolve(true)};
      tx.onerror=()=>{db.close();reject(tx.error)};
    });
  }
  return {put,getAll,get,remove,replaceAll};
})();