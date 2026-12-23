/** UI strings, namespace "matrix-lab" (English is the source). Math symbols in the scene are not translated. */
const messages = {
  title: "Matrix Lab",
  modes: {
    product: "Product AB",
    determinant: "Determinant",
    inverse: "Inverse and conditioning",
  },
  descriptions: {
    product: "A matrix moves the whole plane. AB means first B, then A, so the unit square (dashed) lands in a different place than under BA. Watch the corner (1, 1): the blue and orange dots only meet when the two matrices commute.",
    determinant: "The unit square is turned into a parallelogram spanned by the columns Ae₁ and Ae₂. Its area is |det A|. The sign says whether the plane was flipped over (red). At det A = 0 the square collapses onto a line and cannot be brought back.",
    inverse: "A turns the dashed unit circle into an ellipse, and A⁻¹ undoes it: the point x goes to y = Ax and back. The flatter the ellipse, the larger the condition number κ, and the more digits an inverse or a solve loses.",
  },
  groups: {
    a: "Matrix A",
    b: "Matrix B",
    x: "Point x",
  },
  readouts: {
    commutator: "‖AB − BA‖",
    detA: "det A",
    detB: "det B",
    detAB: "det(AB)",
    det: "det A",
    area: "Area of the image |det A|",
    cond: "Condition number κ",
    digits: "Digits lost, about log₁₀ κ",
  },
  hints: {
    commute: "AB = BA here: these two matrices commute. Try a rotation and a stretch of one axis to break it.",
    collapsed: "det A = 0: the square is squashed onto a line (or a point). Information is lost, so no inverse exists.",
    flipped: "det A < 0: the orientation is flipped, like a reflection. The area is still |det A|.",
    singular: "det A = 0: A is singular and has no inverse. The ellipse has flattened into a segment.",
    illConditioned: "The ellipse is almost flat: κ is large. A small error in y is amplified up to κ times in x.",
  },
  sceneAria: {
    product: "2D view of the plane: the dashed unit square and its images under AB in blue and under BA in orange. The matrix norm of AB minus BA is {commutator}.",
    determinant: "2D view of the plane: the dashed unit square and its image, a parallelogram spanned by the columns of A. The determinant is {det}.",
    inverse: "2D view of the plane: the dashed unit circle, its image under A as an ellipse, a point x and its image y = Ax. The determinant is {det}.",
  },
};
export default messages;
