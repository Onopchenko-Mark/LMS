import Rectangle from "./components/Rectangle";

const Landing_Page = () => {
  return (
    // rectangle
    <div className="bg-[#F0F4F8] w-full h-full">
      <Rectangle
        top={"1.30%"}
        left={"0.810%"}
        d={"M419 616.577V102.893L0.5 0.636879V686.909L419 616.577Z"}
      />
      <Rectangle
        top={"17.2%"}
        left={"73.9%"}
        d={"M0.5 616.577V102.893L419 0.636879V686.909L0.5 616.577Z"}
      />
    </div>
  );
};

export default Landing_Page;
