import ProductCard from "@/Comp/productCard";
import { getProducts } from "@/store/productSlice";
import { Wrench } from "lucide-react";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

export default function Products() {
  const dispatch = useDispatch();
  const { productList } = useSelector((state) => state.products);
  useEffect(() => {
    dispatch(getProducts());
  }, [dispatch]);

  if (productList.length === 0) {
    return (
      <div className="h-screen flex  items-center justify-center gap-2.5">
        <Wrench />
        <h1 className="tracking-widest text-2xl font-bold capitalize text-primary">
          product list not avaialable
        </h1>
      </div>
    );
  }
  return (
    <section className="section min-h-screen">
      <div className="grid grid-cols-2 md:flex md:flex-wrap items-stretch justify-center gap-5">
        {productList.map((product) => (
          <ProductCard product={product} />
        ))}
      </div>
    </section>
  );
}
