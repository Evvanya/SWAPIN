import { Tree, type TreeNode } from './tree';

export const CLOTHING_CATEGORY_ROOT = 'Semua kategori';

function groupForCategory(category: string): string {
  const value = category.trim().toLocaleLowerCase();
  if (/kaos|kemeja|blus|atasan|baju|celana|rok|gaun|dress|outer|jaket|pakaian|shirt|top|bottom/.test(value)) return 'Pakaian';
  if (/sprei|selimut|handuk|linen rumah|sarung bantal|bed|towel/.test(value)) return 'Rumah tangga';
  if (/tas|aksesori|aksesoris|scarf|syal|accessor/.test(value)) return 'Aksesori';
  if (/kain|katun|cotton|denim|batik|linen|wol|wool|sutra|silk|tekstil|fabric/.test(value)) return 'Bahan tekstil';
  return 'Lainnya';
}

/** Build a category hierarchy from the distinct category values in Supabase listings. */
export function buildClothingCategoryTree(databaseCategories: string[]): Tree<string> {
  const tree = new Tree<string>(CLOTHING_CATEGORY_ROOT);
  const uniqueCategories = [...new Set(databaseCategories.map(value => value.trim()).filter(Boolean))];
  for (const category of uniqueCategories) {
    const suggestedGroup = groupForCategory(category);
    const group = category.toLocaleLowerCase() === suggestedGroup.toLocaleLowerCase() ? 'Kategori umum' : suggestedGroup;
    if (!tree.search(group)) tree.add(group, CLOTHING_CATEGORY_ROOT);
    if (!tree.search(category)) tree.add(category, group);
  }
  return tree;
}

export function categoryLeafValues(tree: Tree<string>, category: string): string[] {
  const root = tree.search(category);
  if (!root) return [];
  const values: string[] = [];
  const visit = (node: TreeNode<string>) => {
    if (node.children.length === 0) {
      if (node.value !== CLOTHING_CATEGORY_ROOT) values.push(node.value);
      return;
    }
    node.children.forEach(visit);
  };
  visit(root);
  return values;
}
