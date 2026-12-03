"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import Button from "./Buttons/Button";
import Modal from "./layouts/Modal";

type ReleaseControlProps<T> = {
  url: string; // the item's PATCH .../release route
  released: boolean;
  status: string; // what students see now
  confirm: string; // what the toggle will change
  onChange: (item: T) => void;
};

// The release switch on a graded item's staff page (an assignment or a quiz), confirmed first.
const ReleaseControl = <T extends { released: boolean }>({ url, released, status, confirm, onChange }: ReleaseControlProps<T>) => {
  const [confirming, setConfirming] = useState(false);
  const toggle = async () => {
    try {
      const { data } = await api.patch<T>(url, { released: !released });
      onChange(data);
      toast.success(data.released ? "Grades released to students" : "Grades hidden from students");
    } catch (error) {
      handleAxiosError(error);
    }
    setConfirming(false);
  };

  return (
    <div className="flex flex-wrap justify-between items-center gap-4">
      {confirming && (
        <Modal
          title={released ? "Unrelease grades?" : "Release grades?"}
          closeModal={() => setConfirming(false)}
          footer={<Button text={released ? "Unrelease" : "Release"} onClick={toggle} />}
        >
          <p className="label text-center">{confirm}</p>
        </Modal>
      )}
      <span className="label-sm min-w-0 flex-1 basis-48">{status}</span>
      <Button
        text={released ? "Unrelease grades" : "Release grades"}
        appearance={released ? "hollow" : "normal"}
        className="shrink-0 whitespace-nowrap"
        onClick={() => setConfirming(true)}
      />
    </div>
  );
};

export default ReleaseControl;
