import { useMemo, useEffect, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  Stack,
  CircularProgress,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import CloseIcon from "@mui/icons-material/Close";

type ImageUploadFieldProps = {
  value: File[];
  onChange: (value: File[]) => void;
};

function resizeImage(
  file: File,
  maxWidth = 1200,
  quality = 0.8,
): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const scale = Math.min(1, maxWidth / img.width);
      const targetWidth = Math.round(img.width * scale);
      const targetHeight = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Image compression failed"));
            return;
          }
          const compressedFile = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, "") + ".jpg",
            { type: "image/jpeg" },
          );
          resolve(compressedFile);
        },
        "image/jpeg",
        quality,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image for compression"));
    };

    img.src = objectUrl;
  });
}

export default function ImageUploadField({
  value,
  onChange,
}: ImageUploadFieldProps) {
  const [isCompressing, setIsCompressing] = useState(false);

  const previews = useMemo(
    () => value.map((file) => URL.createObjectURL(file)),
    [value],
  );

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleRemove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    setIsCompressing(true);
    try {
      const files = Array.from(e.target.files);
      const compressed = await Promise.all(
        files.map((file) => resizeImage(file)),
      );
      onChange(compressed);
    } catch (err) {
      console.error("Image compression failed:", err);
    } finally {
      setIsCompressing(false);
    }
  };

  return (
    <Box>
      <Button
        component="label"
        variant="outlined"
        startIcon={
          isCompressing ? <CircularProgress size={16} /> : <CloudUploadIcon />
        }
        disabled={isCompressing}
      >
        {isCompressing ? "Processing..." : "Upload Images"}
        <input
          type="file"
          multiple
          accept="image/*"
          hidden
          onChange={handleFileSelect}
        />
      </Button>

      {previews.length > 0 && (
        <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: "wrap" }}>
          {previews.map((src, index) => (
            <Box key={src} sx={{ position: "relative" }}>
              <Box
                component="img"
                src={src}
                sx={{
                  width: 80,
                  height: 80,
                  objectFit: "cover",
                  borderRadius: 2,
                }}
              />
              <IconButton
                size="small"
                onClick={() => handleRemove(index)}
                sx={{
                  position: "absolute",
                  top: -8,
                  right: -8,
                  bgcolor: "background.paper",
                  boxShadow: 1,
                  "&:hover": { bgcolor: "grey.100" },
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
