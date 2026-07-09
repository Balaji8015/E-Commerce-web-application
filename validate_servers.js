import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const apps = [
  {
    name: "Task 1: E-commerce Store",
    dir: path.join(__dirname, 'Task1_Ecommerce_Store'),
    port: 3001,
    testUrl: "http://localhost:3001/api/products"
  },
  {
    name: "Task 2: Social Media Platform",
    dir: path.join(__dirname, 'Task2_Social_Media_Platform'),
    port: 3002,
    testUrl: "http://localhost:3002/api/posts"
  },
  {
    name: "Task 3: Project Management Tool",
    dir: path.join(__dirname, 'Task3_Project_Management_Tool'),
    port: 3003,
    testUrl: "http://localhost:3003/api/users"
  }
];

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function validateApp(app) {
  console.log(`\n========================================`);
  console.log(`Starting validation for: ${app.name}`);
  console.log(`========================================`);
  
  // Spawn the server process
  const serverProcess = spawn('node', ['server.js'], {
    cwd: app.dir,
    env: { ...process.env, PORT: app.port },
    shell: true
  });

  // Collect some logs to help debug if it fails
  let serverOutput = '';
  serverProcess.stdout.on('data', (data) => {
    serverOutput += data.toString();
  });
  serverProcess.stderr.on('data', (data) => {
    serverOutput += data.toString();
  });

  // Give the server 3 seconds to boot
  await delay(3000);

  let success = false;
  try {
    console.log(`Checking connection: ${app.testUrl}`);
    const res = await fetch(app.testUrl);
    if (res.ok) {
      const data = await res.json();
      console.log(`✅ Success! Response Status: ${res.status}`);
      console.log(`📊 Sample data count returned: ${Array.isArray(data) ? data.length : typeof data}`);
      success = true;
    } else {
      console.log(`❌ Failed! Response Status: ${res.status}`);
    }
  } catch (err) {
    console.log(`❌ Error connecting to server: ${err.message}`);
    console.log(`Server Console Logs:\n${serverOutput}`);
  } finally {
    // Terminate server process
    console.log(`Stopping server process...`);
    serverProcess.kill('SIGINT');
    
    // Additional cleanup on Windows
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', serverProcess.pid, '/f', '/t']);
    }
  }

  return success;
}

async function runAll() {
  let allPassed = true;
  for (const app of apps) {
    const passed = await validateApp(app);
    if (!passed) allPassed = false;
    await delay(1000); // Small cooldown
  }

  console.log(`\n========================================`);
  if (allPassed) {
    console.log(`🎉 ALL SERVERS PASSED INTEGRATION CHECKS!`);
  } else {
    console.log(`⚠️ SOME SERVERS FAILED VALIDATION CHECKS.`);
  }
  console.log(`========================================`);
}

runAll();
