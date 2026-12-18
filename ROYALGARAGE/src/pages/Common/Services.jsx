import { getServices } from "@/store/serviceslice";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Map, Wrench } from "lucide-react";

import ServiceCard from "@/Comp/ServiceCard";

export default function Service() {
  const {
    services: { availableServiceList },
  } = useSelector((state) => state);
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(getServices());
  }, [dispatch]);

  if (availableServiceList.length === 0) {
    return (
      <div className="h-screen flex  items-center justify-center gap-2.5">
        <Wrench />
        <h1 className="tracking-widest text-2xl font-bold capitalize text-primary">
          service list not avaialable
        </h1>
      </div>
    );
  }
  return (
    <>
      <section className="section min-h-screen">
        <div className="grid grid-cols-2 md:flex md:flex-wrap items-stretch justify-center gap-5">
          {availableServiceList.map((service) => (
            <ServiceCard service={service} />
          ))}
        </div>
      </section>
    </>
  );
}
