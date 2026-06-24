// Using built-in fetch
const API_KEY = "AIzaSyBwANNqhQwiS7l1uwJM807vM2Ua9P3qsnM";

async function test() {
  const versions = ['v1', 'v1beta'];
  console.log("--- STARTING LIST MODELS ---");

  for (const v of versions) {
    console.log(`Checking version ${v}...`);
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/${v}/models?key=${API_KEY}`);
      const data = await resp.json();
      if (data.models) {
        console.log(`✅ ${v} found ${data.models.length} models.`);
        data.models.forEach(m => {
          if (m.supportedGenerationMethods.includes('generateContent')) {
            console.log(`   - ${m.name} (Supports content)`);
          }
        });
      } else {
        console.log(`❌ ${v} -> No models returned: ${JSON.stringify(data)}`);
      }
    } catch (e) {
      console.log(`💥 ${v} -> ${e.message}`);
    }
  }
}

test();
