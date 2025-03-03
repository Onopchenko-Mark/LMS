export default function SkeletonCard() {
  return (
    <div className="w-full max-w-sm p-4 border rounded-lg shadow animate-pulse">
      {/* Image */}
      <div className="h-48 bg-gray-300 rounded-md"></div>

      {/* Title */}
      <div className="h-4 w-3/4 bg-gray-300 rounded mt-4"></div>

      {/* Description */}
      <div className="h-4 w-5/6 bg-gray-300 rounded mt-2"></div>
      <div className="h-4 w-2/3 bg-gray-300 rounded mt-2"></div>

      {/* Button */}
      <div className="h-10 w-1/2 bg-gray-300 rounded mt-4"></div>
    </div>
  );
}
