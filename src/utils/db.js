// IndexedDB の操作をまとめたユーティリティ
// idb ライブラリを使って非同期処理を簡単に書く
import { openDB } from 'idb';

// データベース名とバージョン（スキーマ変更時はバージョンを上げる）
const DB_NAME = 'basketball-stats';
const DB_VERSION = 1;

// DB接続を初期化する関数（初回はストアも作成する）
async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // games ストア：試合情報を保存
      if (!db.objectStoreNames.contains('games')) {
        const gameStore = db.createObjectStore('games', {
          keyPath: 'id',
          autoIncrement: true,
        });
        gameStore.createIndex('date', 'date');
      }

      // records ストア：各プレイの記録を保存
      if (!db.objectStoreNames.contains('records')) {
        const recordStore = db.createObjectStore('records', {
          keyPath: 'id',
          autoIncrement: true,
        });
        // gameId で絞り込めるようにインデックスを作成
        recordStore.createIndex('gameId', 'gameId');
        recordStore.createIndex('gameId_quarter', ['gameId', 'quarter']);
      }
    },
  });
}

// ===== Games（試合情報）の操作 =====

// 試合を新規作成して、自動採番された id を返す
export async function createGame(gameData) {
  const db = await getDB();
  return db.add('games', {
    ...gameData,
    createdAt: new Date().toISOString(),
  });
}

// 試合情報を更新する
export async function updateGame(game) {
  const db = await getDB();
  return db.put('games', game);
}

// すべての試合を新しい順に取得する
export async function getAllGames() {
  const db = await getDB();
  const games = await db.getAll('games');
  // createdAt の降順でソート
  return games.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// 特定の試合を id で取得する
export async function getGameById(id) {
  const db = await getDB();
  return db.get('games', id);
}

// ===== Records（プレイ記録）の操作 =====

// プレイを1件追加して id を返す
export async function addRecord(recordData) {
  const db = await getDB();
  return db.add('records', {
    ...recordData,
    createdAt: new Date().toISOString(),
  });
}

// 特定の試合のすべてのプレイを取得する
export async function getRecordsByGameId(gameId) {
  const db = await getDB();
  return db.getAllFromIndex('records', 'gameId', gameId);
}

// プレイを更新する（試合後エディタで詳細追記するときに使う）
export async function updateRecord(record) {
  const db = await getDB();
  return db.put('records', record);
}

// プレイを削除する
export async function deleteRecord(id) {
  const db = await getDB();
  return db.delete('records', id);
}
