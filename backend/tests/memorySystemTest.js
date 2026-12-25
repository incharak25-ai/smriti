/**
 * End-to-End Integration & Security Tests for Smriti Long-Term Personal Memory System
 * Covers Phase 12:
 *  - TEST 1: Memory Persistence (including simulated DB/app restart via WiredTiger storage)
 *  - TEST 2: Person Memory (Ananya + 3 memories + search & natural reminder)
 *  - TEST 3: Memory Continuity (store today, query tomorrow via clientDate)
 *  - TEST 4: Person & Memory Isolation (two elderly accounts cannot see each other's data)
 *  - TEST 5: Memory Correction & Uncertain Fact Confirmation & Deletion
 *  - TEST 6: Ask Saathi (DB-grounded answers + honest refusal when absent + no fabrication)
 *  - TEST 8: Security (no API keys in Flutter, unauthenticated/cross-user 401/403 enforcement)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.SMRITI_AUTO_START = 'false';
process.env.JWT_SECRET = 'test-smriti-jwt-secret-key';

const { app } = require('../server');

function request(serverPort, method, urlPath, { token = null, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (data) headers['Content-Length'] = Buffer.byteLength(data);

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: serverPort,
        path: urlPath,
        method,
        agent: false,
        headers
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let parsed = raw;
          try { parsed = JSON.parse(raw); } catch {}
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function run() {
  const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smriti-persist-test-'));
  let mongod = await MongoMemoryServer.create({
    instance: {
      dbName: 'smriti_test',
      dbPath: dbDir,
      storageEngine: 'wiredTiger'
    }
  });
  let server = null;
  let port = 0;

  const startHttpApp = async () => {
    await mongoose.connect(mongod.getUri(), { dbName: 'smriti_test' });
    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    port = server.address().port;
  };

  const stopHttpAppAndRestartMongo = async () => {
    if (server) {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(resolve));
      server = null;
    }
    await mongoose.disconnect();
    const prevPort = mongod.instanceInfo.port;
    await mongod.stop();

    // Restart WiredTiger against the exact same dbPath to simulate full app/DB restart
    mongod = await MongoMemoryServer.create({
      instance: {
        port: prevPort,
        dbName: 'smriti_test',
        dbPath: dbDir,
        storageEngine: 'wiredTiger'
      }
    });
    await startHttpApp();
  };

  try {
    await startHttpApp();

    // Create two distinct elderly user accounts (User A & User B)
    const signupA = await request(port, 'POST', '/api/auth/patient/signup', {
      body: { name: 'Lakshmi Devi', age: 72, pin: '4321', phoneNumber: '9880011111', preferredLanguage: 'en' }
    });
    assert.equal(signupA.status, 201);
    const tokenA = signupA.body.token;
    const userAId = signupA.body.patient._id;

    const signupB = await request(port, 'POST', '/api/auth/patient/signup', {
      body: { name: 'Mohan Rao', age: 76, pin: '5678', phoneNumber: '9880022222', preferredLanguage: 'en' }
    });
    assert.equal(signupB.status, 201);
    const tokenB = signupB.body.token;
    const userBId = signupB.body.patient._id;

    // ─────────────────────────────────────────────────────────────────────
    // TEST 1: MEMORY PERSISTENCE ACROSS FULL DB & SERVER RESTART
    // ─────────────────────────────────────────────────────────────────────
    const sampleAudioBase64 = Buffer.from('test-pcm-audio-content-longer-than-24-bytes').toString('base64');
    const convCreate = await request(port, 'POST', '/api/conversations', {
      token: tokenA,
      body: {
        title: 'Afternoon Tea Talk',
        mediaType: 'audio',
        mediaData: sampleAudioBase64,
        mediaMimeType: 'audio/m4a',
        durationSeconds: 18,
        transcript: 'My daughter Ananya lives in Mysore. She is a teacher and has two children. She is planning to visit me next Sunday.',
        clientDate: '2026-12-20',
        recordingConsentGiven: true
      }
    });
    assert.equal(convCreate.status, 201);
    assert.equal(convCreate.body.needsPersonConfirmation, true, 'Must ask user to confirm identity rather than blindly assuming');
    assert.equal(convCreate.body.pendingPersonConfirmation.suggestedName, 'Ananya');
    const convId = convCreate.body.conversation._id;
    const mediaUrl = convCreate.body.conversation.mediaUrl;
    assert.ok(mediaUrl && mediaUrl.startsWith('/api/conversations/media/'), 'Media file reference must be linked');

    // Simulate closing and restarting DB + Express application
    await stopHttpAppAndRestartMongo();

    const reloginA = await request(port, 'POST', '/api/auth/patient/login', {
      body: { name: 'Lakshmi Devi', pin: '4321' }
    });
    assert.equal(reloginA.status, 200);
    const freshTokenA = reloginA.body.token;

    const afterRestartConvs = await request(port, 'GET', '/api/conversations', { token: freshTokenA });
    assert.equal(afterRestartConvs.status, 200);
    assert.equal(afterRestartConvs.body.conversations.length, 1);
    assert.equal(afterRestartConvs.body.conversations[0].mediaUrl, mediaUrl);

    const afterRestartMems = await request(port, 'GET', '/api/memories', { token: freshTokenA });
    assert.equal(afterRestartMems.status, 200);
    assert.ok(afterRestartMems.body.memories.length >= 2, 'Extracted memories must persist across restart');
    console.log('✅ PASS | TEST 1: Memory & media persistence across DB/app restart');

    // ─────────────────────────────────────────────────────────────────────
    // TEST 2: PERSON MEMORY (Create Ananya + 3 memories + Search & Reminder)
    // ─────────────────────────────────────────────────────────────────────
    const confirmAnanya = await request(port, 'POST', `/api/conversations/${convId}/confirm-person`, {
      token: freshTokenA,
      body: {
        name: 'Ananya',
        relationship: 'Daughter',
        location: 'Mysore',
        occupation: 'Teacher',
        familyDetails: 'Has two children'
      }
    });
    assert.equal(confirmAnanya.status, 200);
    const ananyaId = confirmAnanya.body.person._id;
    assert.ok(confirmAnanya.body.memoryReminder.includes('Ananya'));
    assert.ok(confirmAnanya.body.memoryReminder.toLowerCase().includes('daughter'));

    // Ensure 3 distinct memories associated with Ananya
    await request(port, 'POST', '/api/memories', {
      token: freshTokenA,
      body: {
        personId: ananyaId,
        content: 'Ananya promised to bring Mysore Pak sweets when she visits.',
        category: 'promises_and_commitments',
        dateKey: '2026-12-20'
      }
    });
    await request(port, 'POST', '/api/memories', {
      token: freshTokenA,
      body: {
        personId: ananyaId,
        content: 'Ananya loves filter coffee every morning.',
        category: 'personal_preferences',
        dateKey: '2026-12-21'
      }
    });

    const personSearch = await request(port, 'GET', '/api/persons?q=Ananya', { token: freshTokenA });
    assert.equal(personSearch.status, 200);
    assert.equal(personSearch.body.persons.length, 1);
    const personDetail = await request(port, 'GET', `/api/persons/${ananyaId}`, { token: freshTokenA });
    assert.equal(personDetail.status, 200);
    assert.ok(personDetail.body.memories.length >= 3, `Expected >= 3 memories for Ananya, got ${personDetail.body.memories.length}`);
    assert.ok(personDetail.body.memoryReminder.includes('Mysore'));
    console.log('✅ PASS | TEST 2: Person Memory Profile (Ananya + >=3 linked memories + natural reminder)');

    // ─────────────────────────────────────────────────────────────────────
    // TEST 3: MEMORY CONTINUITY ACROSS DAYS ("today" -> "tomorrow")
    // ─────────────────────────────────────────────────────────────────────
    await request(port, 'POST', '/api/memories', {
      token: freshTokenA,
      body: {
        content: 'Today I went for an evening walk in Cubbon Park and met my old friend Ramesh.',
        category: 'daily_activities',
        dateKey: '2026-12-23'
      }
    });

    const askTomorrow = await request(port, 'POST', '/api/saathi/ask', {
      token: freshTokenA,
      body: {
        question: 'What did I do yesterday?',
        clientDate: '2026-12-24'
      }
    });
    assert.equal(askTomorrow.status, 200);
    assert.ok(askTomorrow.body.retrievalCount >= 1);
    assert.ok(
      askTomorrow.body.reply.includes('Cubbon Park') || askTomorrow.body.matchedMemories.some(m => m.content.includes('Cubbon Park')),
      'Next-day retrieval must recover yesterday memory'
    );
    console.log('✅ PASS | TEST 3: Memory Continuity (store Day N, retrieve on Day N+1)');

    // ─────────────────────────────────────────────────────────────────────
    // TEST 4: STRICT ISOLATION BETWEEN TWO ELDERLY ACCOUNTS
    // ─────────────────────────────────────────────────────────────────────
    await request(port, 'POST', '/api/memories', {
      token: tokenB,
      body: {
        content: 'Mohan enjoys evening Carnatic music at Lalbagh.',
        category: 'personal_preferences',
        dateKey: '2026-12-23'
      }
    });

    const userAList = await request(port, 'GET', '/api/memories', { token: freshTokenA });
    const userBList = await request(port, 'GET', '/api/memories', { token: tokenB });
    assert.ok(userAList.body.memories.every(m => !m.content.includes('Carnatic')));
    assert.ok(userBList.body.memories.every(m => !m.content.includes('Ananya')));

    const userBAskAnanya = await request(port, 'POST', '/api/saathi/ask', {
      token: tokenB,
      body: { question: 'What did Ananya tell me?' }
    });
    assert.equal(userBAskAnanya.status, 200);
    assert.equal(userBAskAnanya.body.retrievalCount, 0, 'User B must retrieve zero memories belonging to User A');
    assert.ok(userBAskAnanya.body.reply.includes("don't have that memory recorded yet"));
    console.log('✅ PASS | TEST 4: Strict user-level isolation between User A and User B');

    // ─────────────────────────────────────────────────────────────────────
    // TEST 5: MEMORY CORRECTION & UNCERTAIN MEMORY CONFIRMATION
    // ─────────────────────────────────────────────────────────────────────
    const uncertainCreate = await request(port, 'POST', '/api/memories', {
      token: freshTokenA,
      body: {
        content: 'Maybe my dental checkup is on Tuesday at 10 AM.',
        category: 'medical_appointments_and_reminders',
        extractFromText: true,
        dateKey: '2026-12-23'
      }
    });
    assert.equal(uncertainCreate.status, 201);
    const uncertainMem = uncertainCreate.body.memories[0];
    assert.equal(uncertainMem.status, 'needs_confirmation', 'Uncertain info must NOT silently become a confirmed fact');

    const correctedRes = await request(port, 'PATCH', `/api/memories/${uncertainMem._id}`, {
      token: freshTokenA,
      body: {
        content: 'Confirmed: Dental checkup is on Wednesday at 11 AM with Dr. Rao.'
      }
    });
    assert.equal(correctedRes.status, 200);
    assert.equal(correctedRes.body.memory.status, 'confirmed');

    const searchCorrected = await request(port, 'GET', '/api/memories/search?q=dental%20Wednesday', {
      token: freshTokenA
    });
    assert.equal(searchCorrected.status, 200);
    assert.ok(searchCorrected.body.matchedMemories.some(m => m.content.includes('Wednesday at 11 AM')));
    console.log('✅ PASS | TEST 5: Uncertain memory guard & memory correction retrieval');

    // ─────────────────────────────────────────────────────────────────────
    // TEST 6: ASK SAATHI DB-GROUNDED RETRIEVAL & HONESTY WHEN MISSING
    // ─────────────────────────────────────────────────────────────────────
    const saathiVisit = await request(port, 'POST', '/api/saathi/ask', {
      token: freshTokenA,
      body: { question: 'Who was the person who wanted to visit me?', clientDate: '2026-12-24' }
    });
    assert.equal(saathiVisit.status, 200);
    assert.ok(saathiVisit.body.retrievalCount >= 1);
    assert.ok(saathiVisit.body.reply.includes('Ananya'));

    const saathiMissing = await request(port, 'POST', '/api/saathi/ask', {
      token: freshTokenA,
      body: { question: 'What is my Swiss bank vault code?', clientDate: '2026-12-24' }
    });
    assert.equal(saathiMissing.status, 200);
    assert.equal(saathiMissing.body.retrievalCount, 0);
    assert.ok(saathiMissing.body.reply.includes("don't have that memory recorded yet"));
    console.log('✅ PASS | TEST 6: Ask Saathi DB-grounded retrieval & zero fabrication');

    // ─────────────────────────────────────────────────────────────────────
    // TEST 8: SECURITY & UNAUTHORIZED ACCESS ENFORCEMENT
    // ─────────────────────────────────────────────────────────────────────
    const unauthRes = await request(port, 'GET', '/api/memories');
    assert.equal(unauthRes.status, 401);

    const crossUserMemAttempt = await request(port, 'GET', `/api/memories?userId=${userAId}`, { token: tokenB });
    assert.equal(crossUserMemAttempt.status, 403);

    const crossUserPersonAttempt = await request(port, 'GET', `/api/persons/${ananyaId}`, { token: tokenB });
    assert.ok([403, 404].includes(crossUserPersonAttempt.status), 'User B cannot read User A person profile');

    // Protected media route enforcement
    const unauthMedia = await request(port, 'GET', mediaUrl);
    assert.equal(unauthMedia.status, 401);
    const crossMedia = await request(port, 'GET', mediaUrl, { token: tokenB });
    assert.equal(crossMedia.status, 403);
    const ownerMedia = await request(port, 'GET', mediaUrl, { token: freshTokenA });
    assert.equal(ownerMedia.status, 200);

    // Verify no Gemini API keys hardcoded inside smriti_mobile/lib
    const flutterRoot = path.resolve(__dirname, '..', '..', 'smriti_mobile', 'lib');
    const walkDart = (dir) => {
      let out = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) out.push(...walkDart(p));
        else if (e.name.endsWith('.dart')) out.push(p);
      }
      return out;
    };
    for (const dartFile of walkDart(flutterRoot)) {
      const src = fs.readFileSync(dartFile, 'utf8');
      assert.ok(!src.includes('AIza'), `API key literal found in ${dartFile}`);
      assert.ok(!/GEMINI_API_KEY/i.test(src), `GEMINI_API_KEY reference found in Flutter source ${dartFile}`);
    }
    console.log('✅ PASS | TEST 8: Security, auth isolation, protected media & zero Flutter API keys');

    console.log('\n🎉 All 7 backend/security verification suites passed!');
  } finally {
    if (server) {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    fs.rmSync(dbDir, { recursive: true, force: true });
    // Remove synthetic .m4a media files created during test runs
    const memUploads = path.resolve(__dirname, '..', 'uploads', 'memories');
    if (fs.existsSync(memUploads)) {
      for (const f of fs.readdirSync(memUploads)) {
        if (f.endsWith('.m4a') && f !== '.gitkeep') {
          try {
            const full = path.join(memUploads, f);
            const buf = fs.readFileSync(full);
            if (buf.toString('utf8').includes('test-pcm-audio-content')) {
              fs.unlinkSync(full);
            }
          } catch {}
        }
      }
    }
  }
}

run().catch((err) => {
  console.error('❌ Backend integration suite failed:', err);
  process.exit(1);
});
