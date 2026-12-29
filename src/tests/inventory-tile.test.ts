import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('InventoryTile thumbnail configuration', () => {
  it('uses centered placeholder container and cover thumbnails', () => {
    const tilePath = path.resolve(process.cwd(), 'src/components/inventory-tile.tsx');
    const tileSource = readFileSync(tilePath, 'utf8');

    expect(tileSource).toContain('resizeMode="cover"');
    expect(tileSource).toContain('placeholderContainer');
    expect(tileSource).toContain('...StyleSheet.absoluteFill');
    expect(tileSource).toContain("width: '84%'");
    expect(tileSource).toContain("alignItems: 'center'");
    expect(tileSource).toContain("justifyContent: 'center'");
  });
});
