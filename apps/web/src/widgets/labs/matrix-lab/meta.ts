/** Registry metadata for the Matrix Lab (first mode = default). */
export const meta = {
  title: "Matrix Lab",
  description: "2×2 matrices as maps of the plane: the product AB and why order matters, the determinant as signed area, the inverse and the condition number",
  modes: ["product", "determinant", "inverse"],
  /** content mode names accepted as aliases */
  aliases: {
    multiplication: "product",
    order: "product",
    composition: "product",
    det: "determinant",
    area: "determinant",
    invert: "inverse",
    conditioning: "inverse",
    "condition-number": "inverse",
  } as Record<string, string>,
};

export default meta;
