import { axios } from 'axios';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NAS_IP = process.env.NAS_IP || '192.168.1.100'; // Fallback to a common default

async function verifyNas(ip: string) {
  console.log(`[NAS] Checking UGREEN NAS at http://${ip}:9999...`);
  try {
    // UGREEN NAS usually has its management API on port 9999
    const response = await axios.get(`http://${ip}:9999/api/v1/system/info`, { timeout: 3000 });
    if (response.status === 200) {
      console.log(`[NAS] Successfully connected to UGREEN NAS!`);
      console.log(`[NAS] Model: ${response.data.model || 'Unknown'}`);
      console.log(`[NAS] Hostname: ${response.data.hostname || 'Unknown'}`);
      return true;
    }
  } catch (err: any) {
    console.warn(`[NAS] Could not connect to http://${ip}:9999. Error: ${err.message}`);
  }

  console.log(`[NAS] Trying standard HTTP port 80/443...`);
  try {
    const response = await axios.get(`http://${ip}/`, { timeout: 2000 });
    if (response.status === 200) {
      console.log(`[NAS] Found a web server at http://${ip}. Please verify this is your NAS.`);
      return true;
    }
  } catch (err: any) {
    console.error(`[NAS] Failed to find UGREEN NAS at ${ip}.`);
  }
  return false;
}

const main = async () => {
  const targetIp = process.argv[2] || NAS_IP;
  const found = await verifyNas(targetIp);
  if (!found) {
    console.log('\n[TIP] Make sure your NAS is on and "Bonjour/Discovery" is enabled in Control Panel > File Service.');
    console.log('[TIP] You can find your IP at https://find.ugnas.com');
  }
};

main().catch(console.error);
