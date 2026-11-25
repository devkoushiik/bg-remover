export interface SampleImage {
  id: string;
  label: string;
  src: string;
}

export const SAMPLE_IMAGES: SampleImage[] = [
  { id: "person", label: "Portrait", src: "/samples/person.jpg" },
  { id: "animal", label: "Orange Cat", src: "/samples/animal.jpg" },
  { id: "car", label: "White Car", src: "/samples/car.jpg" },
  { id: "product", label: "Luxury Watch", src: "/samples/product.jpg" },
];
