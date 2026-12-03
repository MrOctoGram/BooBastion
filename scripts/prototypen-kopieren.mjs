// Kopiert die alten Stil-Prototypen in den Build, damit sie auf der Spielseite
// weiterhin unter /prototyp/... erreichbar sind.
import { cpSync, existsSync } from 'node:fs';

if (existsSync('prototyp')) {
  cpSync('prototyp', 'dist/prototyp', { recursive: true });
  console.log('Prototypen nach dist/prototyp kopiert.');
}
