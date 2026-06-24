// Banco local offline-first.
// No Cordova Android usamos SQLite real via plugin cordova-sqlite-storage.
// No navegador, usamos IndexedDB apenas como fallback para teste.
var localDB = null;
var localDBTipo = null; // 'sqlite' ou 'indexeddb'
var localDBReadyPromise = null;

function abrirBancoLocal() {
  if (localDBReadyPromise) return localDBReadyPromise;

  localDBReadyPromise = new Promise(function (resolve, reject) {
    if (window.sqlitePlugin) {
      abrirBancoSQLite()
        .then(resolve)
        .catch(function (erroSQLite) {
          console.error('Erro ao abrir SQLite. Tentando IndexedDB como fallback:', erroSQLite);
          abrirBancoIndexedDB().then(resolve).catch(reject);
        });
      return;
    }

    console.warn('Plugin SQLite não encontrado. Usando IndexedDB como fallback de navegador.');
    abrirBancoIndexedDB().then(resolve).catch(reject);
  });

  return localDBReadyPromise;
}

function garantirBancoLocal() {
  if (localDB) return Promise.resolve(localDB);
  return abrirBancoLocal();
}

// ─────────────────────────────────────────────
// SQLite REAL — Cordova
// ─────────────────────────────────────────────
function abrirBancoSQLite() {
  return new Promise(function (resolve, reject) {
    try {
      var sqlite = window.sqlitePlugin.openDatabase({
        name: 'deliverEats.db',
        location: 'default'
      });

      sqlite.transaction(function (tx) {
        tx.executeSql(
          'CREATE TABLE IF NOT EXISTS pedidos (' +
            'localId INTEGER PRIMARY KEY AUTOINCREMENT, ' +
            'userId TEXT NOT NULL, ' +
            'userEmail TEXT, ' +
            'items TEXT NOT NULL, ' +
            'total REAL NOT NULL, ' +
            'status TEXT NOT NULL, ' +
            'criadoEm TEXT NOT NULL, ' +
            'sincronizado INTEGER NOT NULL DEFAULT 0, ' +
            'firebaseId TEXT' +
          ')'
        );

        tx.executeSql('CREATE INDEX IF NOT EXISTS idx_pedidos_userId ON pedidos(userId)');
        tx.executeSql('CREATE INDEX IF NOT EXISTS idx_pedidos_sinc ON pedidos(sincronizado)');
      }, function (error) {
        reject(error);
      }, function () {
        localDB = sqlite;
        localDBTipo = 'sqlite';
        console.log('✅ SQLite real aberto com sucesso');
        resolve(localDB);
      });
    } catch (e) {
      reject(e);
    }
  });
}

function salvarPedidoSQLite(pedido) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      localDB.transaction(function (tx) {
        tx.executeSql(
          'INSERT INTO pedidos (userId, userEmail, items, total, status, criadoEm, sincronizado) VALUES (?, ?, ?, ?, ?, ?, 0)',
          [
            pedido.userId,
            pedido.userEmail || '',
            JSON.stringify(pedido.items || []),
            Number(pedido.total || 0),
            pedido.status || 'recebido',
            pedido.criadoEm || new Date().toISOString()
          ],
          function (tx, result) {
            resolve(result.insertId);
          },
          function (tx, error) {
            reject(error);
            return true;
          }
        );
      }, reject);
    });
  });
}

function buscarPedidosPendentesSQLite() {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      localDB.readTransaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM pedidos WHERE sincronizado = 0 ORDER BY localId ASC',
          [],
          function (tx, result) {
            resolve(resultadoSQLiteParaArray(result));
          },
          function (tx, error) {
            reject(error);
            return true;
          }
        );
      }, reject);
    });
  });
}

function marcarComoSincronizadoSQLite(localId, firebaseId) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      localDB.transaction(function (tx) {
        tx.executeSql(
          'UPDATE pedidos SET sincronizado = 1, firebaseId = ? WHERE localId = ?',
          [firebaseId, localId],
          function () { resolve(); },
          function (tx, error) {
            reject(error);
            return true;
          }
        );
      }, reject);
    });
  });
}

function buscarUltimoPedidoSQLite(userId) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      localDB.readTransaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM pedidos WHERE userId = ? ORDER BY localId DESC LIMIT 1',
          [userId],
          function (tx, result) {
            var rows = resultadoSQLiteParaArray(result);
            resolve(rows[0] || null);
          },
          function (tx, error) {
            reject(error);
            return true;
          }
        );
      }, reject);
    });
  });
}

function buscarPedidosLocaisUsuarioSQLite(userId) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      localDB.readTransaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM pedidos WHERE userId = ? ORDER BY localId DESC',
          [userId],
          function (tx, result) {
            resolve(resultadoSQLiteParaArray(result));
          },
          function (tx, error) {
            reject(error);
            return true;
          }
        );
      }, reject);
    });
  });
}

function resultadoSQLiteParaArray(result) {
  var arr = [];
  for (var i = 0; i < result.rows.length; i++) {
    arr.push(normalizarPedidoLocal(result.rows.item(i)));
  }
  return arr;
}

function normalizarPedidoLocal(row) {
  var pedido = Object.assign({}, row);

  if (typeof pedido.items === 'string') {
    try {
      pedido.items = JSON.parse(pedido.items);
    } catch (e) {
      pedido.items = [];
    }
  }

  pedido.localId = Number(pedido.localId);
  pedido.total = Number(pedido.total || 0);
  pedido.sincronizado = Number(pedido.sincronizado || 0);
  return pedido;
}

// ─────────────────────────────────────────────
// IndexedDB — fallback para testar no navegador
// ─────────────────────────────────────────────
function abrirBancoIndexedDB() {
  return new Promise(function (resolve, reject) {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB não está disponível neste ambiente.'));
      return;
    }

    var req = indexedDB.open('deliverEatsDB', 1);

    req.onupgradeneeded = function (e) {
      var idb = e.target.result;
      if (!idb.objectStoreNames.contains('pedidos')) {
        var store = idb.createObjectStore('pedidos', { keyPath: 'localId', autoIncrement: true });
        store.createIndex('sincronizado', 'sincronizado', { unique: false });
        store.createIndex('userId', 'userId', { unique: false });
      }
    };

    req.onsuccess = function (e) {
      localDB = e.target.result;
      localDBTipo = 'indexeddb';
      console.log('✅ IndexedDB aberto com sucesso');
      resolve(localDB);
    };

    req.onerror = function (e) {
      reject(e.target.error);
    };
  });
}

function salvarPedidoIndexedDB(pedido) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      var tx = localDB.transaction('pedidos', 'readwrite');
      var store = tx.objectStore('pedidos');
      var req = store.add(Object.assign({}, pedido, { sincronizado: 0 }));
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error); };
    });
  });
}

function buscarPedidosPendentesIndexedDB() {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      var tx = localDB.transaction('pedidos', 'readonly');
      var store = tx.objectStore('pedidos');
      var idx = store.index('sincronizado');
      var req = idx.getAll(0);
      req.onsuccess = function (e) { resolve(e.target.result || []); };
      req.onerror = function (e) { reject(e.target.error); };
    });
  });
}

function marcarComoSincronizadoIndexedDB(localId, firebaseId) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      var tx = localDB.transaction('pedidos', 'readwrite');
      var store = tx.objectStore('pedidos');
      var getReq = store.get(localId);

      getReq.onsuccess = function (e) {
        var registro = e.target.result;
        if (!registro) { resolve(); return; }
        registro.sincronizado = 1;
        registro.firebaseId = firebaseId;
        var putReq = store.put(registro);
        putReq.onsuccess = function () { resolve(); };
        putReq.onerror = function (err) { reject(err); };
      };

      getReq.onerror = function (e) { reject(e.target.error); };
    });
  });
}

function buscarUltimoPedidoIndexedDB(userId) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      var tx = localDB.transaction('pedidos', 'readonly');
      var store = tx.objectStore('pedidos');
      var idx = store.index('userId');
      var req = idx.getAll(userId);

      req.onsuccess = function (e) {
        var todos = e.target.result || [];
        var ultimo = todos.sort(function (a, b) { return b.localId - a.localId; })[0] || null;
        resolve(ultimo);
      };

      req.onerror = function (e) { reject(e.target.error); };
    });
  });
}

function buscarPedidosLocaisUsuarioIndexedDB(userId) {
  return garantirBancoLocal().then(function () {
    return new Promise(function (resolve, reject) {
      var tx = localDB.transaction('pedidos', 'readonly');
      var store = tx.objectStore('pedidos');
      var idx = store.index('userId');
      var req = idx.getAll(userId);
      req.onsuccess = function (e) { resolve(e.target.result || []); };
      req.onerror = function (e) { reject(e.target.error); };
    });
  });
}

// ─────────────────────────────────────────────
// Funções públicas usadas pelo resto do app
// ─────────────────────────────────────────────
function salvarPedidoLocal(pedido) {
  return garantirBancoLocal().then(function () {
    return localDBTipo === 'sqlite' ? salvarPedidoSQLite(pedido) : salvarPedidoIndexedDB(pedido);
  });
}

function buscarPedidosPendentes() {
  return garantirBancoLocal().then(function () {
    return localDBTipo === 'sqlite' ? buscarPedidosPendentesSQLite() : buscarPedidosPendentesIndexedDB();
  });
}

function marcarComoSincronizado(localId, firebaseId) {
  return garantirBancoLocal().then(function () {
    return localDBTipo === 'sqlite' ? marcarComoSincronizadoSQLite(localId, firebaseId) : marcarComoSincronizadoIndexedDB(localId, firebaseId);
  });
}

function buscarUltimoPedidoLocal(userId) {
  return garantirBancoLocal().then(function () {
    return localDBTipo === 'sqlite' ? buscarUltimoPedidoSQLite(userId) : buscarUltimoPedidoIndexedDB(userId);
  });
}

function buscarPedidosLocaisUsuario(userId) {
  return garantirBancoLocal().then(function () {
    return localDBTipo === 'sqlite' ? buscarPedidosLocaisUsuarioSQLite(userId) : buscarPedidosLocaisUsuarioIndexedDB(userId);
  });
}

window.abrirBancoLocal = abrirBancoLocal;
window.garantirBancoLocal = garantirBancoLocal;
window.salvarPedidoLocal = salvarPedidoLocal;
window.buscarPedidosPendentes = buscarPedidosPendentes;
window.marcarComoSincronizado = marcarComoSincronizado;
window.buscarUltimoPedidoLocal = buscarUltimoPedidoLocal;
window.buscarPedidosLocaisUsuario = buscarPedidosLocaisUsuario;
