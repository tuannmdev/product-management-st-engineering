import type { CategoryTreeNode } from "@/types/catalog";

export type FlatCategory = {
  id: string;
  name: string;
  depth: number;
  path: string;
  node: CategoryTreeNode;
};

export const flattenCategories = (
  nodes: readonly CategoryTreeNode[],
  depth = 0,
  parentPath = "",
): FlatCategory[] =>
  nodes.flatMap((node) => {
    const path = parentPath ? `${parentPath} / ${node.name}` : node.name;
    return [
      { id: node.id, name: node.name, depth, path, node },
      ...flattenCategories(node.children, depth + 1, path),
    ];
  });

export const collectDescendantIds = (node: CategoryTreeNode): Set<string> => {
  const ids = new Set<string>([node.id]);
  node.children.forEach((child) => collectDescendantIds(child).forEach((id) => ids.add(id)));
  return ids;
};

export const toCategoryOptions = (nodes: readonly CategoryTreeNode[]) =>
  flattenCategories(nodes).map((category) => ({ value: category.id, label: category.path }));
