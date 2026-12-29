import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Inventory route presentation options', () => {
  it('sets inventory create/edit to card presentation in root stack', () => {
    const layoutPath = path.resolve(process.cwd(), 'src/app/_layout.tsx');
    const layoutSource = readFileSync(layoutPath, 'utf8');

    expect(layoutSource).toContain('name="inventory/create"');
    expect(layoutSource).toContain("options={{ presentation: 'card' }}");
    expect(layoutSource).toContain('name="inventory/edit/[inventoryItemId]"');
  });
});
