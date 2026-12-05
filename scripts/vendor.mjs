import {copyFile} from "node:fs/promises";
await copyFile("node_modules/@supabase/supabase-js/dist/umd/supabase.js","docs/assets/supabase.js");
await copyFile("node_modules/@supabase/supabase-js/LICENSE","docs/assets/SUPABASE-LICENSE.txt");
