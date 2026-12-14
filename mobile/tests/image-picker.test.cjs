const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const React = require("react");
const renderer = require("react-test-renderer");
const typescript = require("typescript");

const projectRoot = path.resolve(__dirname, "..");
const jpeg = Buffer.from([255, 216, 255, ...new Array(40).fill(0)]).toString(
  "base64",
);
const png = Buffer.from(
  "\x89PNG\r\n\x1a\n" + "\0".repeat(40),
  "binary",
).toString("base64");
const gif = Buffer.from("GIF89a" + "\0".repeat(40), "binary").toString(
  "base64",
);
const productOptions = { aspect: [4, 3], kind: "product" };
const profileOptions = { aspect: [1, 1], kind: "profile" };

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const loadModule = (relativePath, mocks = {}, globals = {}) => {
  const loaded = { exports: {} };
  const source = typescript.transpileModule(
    fs.readFileSync(path.join(projectRoot, relativePath), "utf8"),
    {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        target: typescript.ScriptTarget.ES2022,
      },
    },
  ).outputText;

  vm.runInNewContext(source, {
    module: loaded,
    exports: loaded.exports,
    console,
    atob,
    btoa,
    Uint8Array,
    ArrayBuffer,
    ...globals,
    require(moduleName) {
      if (Object.hasOwn(mocks, moduleName)) return mocks[moduleName];
      if (moduleName.startsWith("@/")) {
        return loadModule(moduleName.slice(2) + ".ts", mocks, globals);
      }

      return require(require.resolve(moduleName, { paths: [projectRoot] }));
    },
  });

  return loaded.exports;
};

const makePicker = (options = {}) => {
  const calls = {
    permissions: 0,
    gallery: [],
    files: [],
    reads: [],
    decoded: [],
  };
  const galleryAsset = {
    uri: "file:///gallery.jpg",
    base64: jpeg,
    mimeType: "image/png",
    fileSize: 43,
    ...options.galleryAsset,
  };
  const fileAsset = {
    uri: "file:///document.jpg",
    name: "document.jpg",
    mimeType: "image/jpeg",
    size: 43,
    ...options.fileAsset,
  };
  const loaded = loadModule("src/utils/pickImage.ts", {
    "react-native": {
      Platform: { OS: options.platform ?? "android" },
      Image: {
        getSize: (uri, onSuccess, onFailure) => {
          calls.decoded.push(uri);
          if (options.decodeError) {
            onFailure(new Error("Image could not be decoded."));
            return;
          }

          const dimensions = options.dimensions ?? { width: 100, height: 100 };
          onSuccess(dimensions.width, dimensions.height);
        },
      },
    },
    "expo-image-picker": {
      requestMediaLibraryPermissionsAsync: async () => {
        calls.permissions += 1;

        return { granted: options.permission ?? true };
      },
      launchImageLibraryAsync: (pickerOptions) => {
        calls.gallery.push(pickerOptions);

        return options.galleryResult
          ? options.galleryResult()
          : Promise.resolve({
              canceled: options.cancelGallery ?? false,
              assets: options.missingGalleryAsset ? [] : [galleryAsset],
            });
      },
    },
    "expo-document-picker": {
      getDocumentAsync: (pickerOptions) => {
        calls.files.push(pickerOptions);

        return Promise.resolve({
          canceled: options.cancelFiles ?? false,
          assets: options.missingFileAsset ? [] : [fileAsset],
        });
      },
    },
    "@/src/utils/readImageFile": {
      readImageFile: async (asset, maximumBytes) => {
        calls.reads.push({ asset, maximumBytes });
        if (options.readError)
          throw new Error("The selected file cannot be read.");

        return options.fileBase64 ?? jpeg;
      },
    },
  });

  return { ...loaded, calls };
};

const plain = (value) => JSON.parse(JSON.stringify(value));

test("gallery leaves product images uncropped and validates bytes instead of reported MIME", async () => {
  const picker = makePicker();
  const image = await picker.pickImage("gallery", productOptions);

  assert.equal(picker.calls.permissions, 1);
  assert.deepEqual(plain(picker.calls.gallery[0]), {
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.8,
    base64: true,
  });
  assert.equal(image.contentType, "image/jpeg");
  assert.equal(image.base64, jpeg);
  assert.equal(image.uri, "file:///gallery.jpg");
});

test("file browser filters product formats and works without photo permission", async () => {
  const picker = makePicker({ permission: false, fileBase64: png });
  const image = await picker.pickImage("files", productOptions);

  assert.equal(picker.calls.permissions, 0);
  assert.equal(picker.calls.gallery.length, 0);
  assert.deepEqual(plain(picker.calls.files[0]), {
    type: ["image/jpeg", "image/png", "image/webp"],
    multiple: false,
    copyToCacheDirectory: true,
    base64: false,
  });
  assert.equal(picker.calls.reads[0].maximumBytes, 5 * 1024 * 1024);
  assert.equal(image.contentType, "image/png");
});

test("denied native gallery permission never launches a picker", async () => {
  const picker = makePicker({ permission: false });

  await assert.rejects(
    () => picker.pickImage("gallery", productOptions),
    /photo library|permission/i,
  );
  assert.equal(picker.calls.gallery.length, 0);
});

test("web gallery launches in the original click without an awaited permission request", async () => {
  const picker = makePicker({ platform: "web", permission: false });
  const pending = picker.pickImage("gallery", productOptions);

  assert.equal(picker.calls.gallery.length, 1);
  assert.equal(picker.calls.permissions, 0);
  assert.equal((await pending).contentType, "image/jpeg");
});

test("cancelling either browser preserves no selection and avoids reading content", async () => {
  const picker = makePicker({ cancelGallery: true, cancelFiles: true });

  assert.equal(await picker.pickImage("gallery", productOptions), null);
  assert.equal(await picker.pickImage("files", productOptions), null);
  assert.equal(picker.calls.reads.length, 0);
});

test("missing assets fail with a readable image-selection error", async () => {
  const picker = makePicker({
    missingGalleryAsset: true,
    missingFileAsset: true,
  });

  await assert.rejects(
    () => picker.pickImage("gallery", productOptions),
    /image|file/i,
  );
  await assert.rejects(
    () => picker.pickImage("files", productOptions),
    /image|file/i,
  );
});

test("file metadata rejects oversized images before reading them", async () => {
  const product = makePicker({ fileAsset: { size: 5 * 1024 * 1024 + 1 } });
  const profile = makePicker({ fileAsset: { size: 50 * 1024 * 1024 + 1 } });

  await assert.rejects(
    () => product.pickImage("files", productOptions),
    /5 MB|5 MiB/i,
  );
  await assert.rejects(
    () => profile.pickImage("files", profileOptions),
    /50 MB|50 MiB/i,
  );
  assert.equal(product.calls.reads.length, 0);
  assert.equal(profile.calls.reads.length, 0);
});

test("missing or understated metadata cannot bypass actual product byte limits", async () => {
  const oversizedBytes = Buffer.alloc(5 * 1024 * 1024 + 1);
  oversizedBytes.set([255, 216, 255]);

  for (const size of [undefined, 1]) {
    const picker = makePicker({
      fileAsset: { size },
      fileBase64: oversizedBytes.toString("base64"),
    });

    await assert.rejects(
      () => picker.pickImage("files", productOptions),
      /5 MB|5 MiB/i,
    );
    assert.equal(picker.calls.reads.length, 1);
  }
});

test("a product image exactly at the existing five-mebibyte limit is accepted", async () => {
  const bytes = Buffer.alloc(5 * 1024 * 1024);
  bytes.set([255, 216, 255]);
  const picker = makePicker({
    fileAsset: { size: bytes.length },
    fileBase64: bytes.toString("base64"),
  });

  assert.equal(
    (await picker.pickImage("files", productOptions)).contentType,
    "image/jpeg",
  );
});

test("renaming unsupported or non-image files cannot bypass product restrictions", async () => {
  for (const fileBase64 of [
    gif,
    Buffer.from("%PDF-1.4 fake image").toString("base64"),
    "",
  ]) {
    const picker = makePicker({ fileBase64 });

    await assert.rejects(
      () => picker.pickImage("files", productOptions),
      /JPEG|PNG|WebP|image/i,
    );
  }
});

test("profile browser retains image formats, validates decoding, and uses its storage limit", async () => {
  const picker = makePicker({
    fileAsset: { name: "avatar.gif", mimeType: "image/gif" },
    fileBase64: gif,
  });
  const image = await picker.pickImage("files", profileOptions);

  assert.equal(picker.calls.files[0].type, "image/*");
  assert.equal(picker.calls.reads[0].maximumBytes, 50 * 1024 * 1024);
  assert.equal(image.contentType, "image/gif");
  assert.deepEqual(picker.calls.decoded, ["file:///document.jpg"]);
});

test("profile rejects a file that claims to be an image but cannot decode", async () => {
  const picker = makePicker({
    decodeError: true,
    fileBase64: Buffer.from("renamed PDF contents").toString("base64"),
  });

  await assert.rejects(
    () => picker.pickImage("files", profileOptions),
    /image|decode/i,
  );
});

test("profile rejects non-image MIME types and invalid dimensions", async () => {
  const document = makePicker({
    fileAsset: { mimeType: "application/pdf", name: "photo.pdf" },
    fileBase64: Buffer.from("%PDF-1.4 contents").toString("base64"),
  });
  const dimensions = makePicker({ dimensions: { width: 0, height: 100 } });

  await assert.rejects(
    () => document.pickImage("files", profileOptions),
    /image/i,
  );
  await assert.rejects(
    () => dimensions.pickImage("files", profileOptions),
    /image/i,
  );
});

test("concurrent selections open only one system picker and unlock after cancellation", async () => {
  let finish;
  const picker = makePicker({
    platform: "web",
    galleryResult: () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  });
  const first = picker.pickImage("gallery", productOptions);

  assert.equal(await picker.pickImage("files", productOptions), null);
  assert.equal(picker.calls.files.length, 0);
  finish({ canceled: true, assets: [] });
  assert.equal(await first, null);
  assert.equal(
    (await picker.pickImage("files", productOptions)).contentType,
    "image/jpeg",
  );
});

test("file read failures release the selection lock for a retry", async () => {
  const picker = makePicker({ readError: true });

  await assert.rejects(
    () => picker.pickImage("files", productOptions),
    /cannot be read/i,
  );
  assert.equal(
    (await picker.pickImage("gallery", productOptions)).contentType,
    "image/jpeg",
  );
});

const mountHook = async (useHook) => {
  let value;
  let root;
  const Harness = () => {
    value = useHook();

    return null;
  };

  await renderer.act(async () => {
    root = renderer.create(React.createElement(Harness));
  });

  return {
    get value() {
      return value;
    },
    async rerender() {
      await renderer.act(async () => root.update(React.createElement(Harness)));
    },
    async unmount() {
      await renderer.act(async () => root.unmount());
    },
  };
};

test("native source selection waits for sheet dismissal and ignores repeated presses", async () => {
  const calls = [];
  let visible = true;
  const loaded = loadModule("src/hooks/modals/useImageSourceBottomSheet.ts", {
    "react-native": { Platform: { OS: "ios" } },
  });
  const mounted = await mountHook(() =>
    loaded.useImageSourceBottomSheet({
      visible,
      onClose: () => {
        calls.push("close");
        visible = false;
      },
      onSelect: (source) => calls.push(source),
    }),
  );

  await renderer.act(async () => {
    mounted.value.handleSelect("files");
    mounted.value.handleSelect("gallery");
  });
  assert.deepEqual(calls, ["close"]);
  await mounted.rerender();
  await renderer.act(async () => {
    mounted.value.handleDismiss();
    mounted.value.handleDismiss();
  });
  assert.deepEqual(calls, ["close", "files"]);
  await mounted.unmount();
});

test("source sheet cancellation never launches a browser and reopening permits another choice", async () => {
  const calls = [];
  let visible = true;
  const loaded = loadModule("src/hooks/modals/useImageSourceBottomSheet.ts", {
    "react-native": { Platform: { OS: "android" } },
  });
  const mounted = await mountHook(() =>
    loaded.useImageSourceBottomSheet({
      visible,
      onClose: () => {
        calls.push("close");
        visible = false;
      },
      onSelect: (source) => calls.push(source),
    }),
  );

  await renderer.act(async () => mounted.value.handleClose());
  await mounted.rerender();
  await renderer.act(async () => mounted.value.handleDismiss());
  assert.deepEqual(calls, ["close"]);
  visible = true;
  await mounted.rerender();
  await renderer.act(async () => mounted.value.handleSelect("gallery"));
  await mounted.rerender();
  await renderer.act(async () => mounted.value.handleDismiss());
  assert.deepEqual(calls, ["close", "close", "gallery"]);
  await mounted.unmount();
});

test("web source selection dispatches from the press before dismissal", async () => {
  const calls = [];
  const loaded = loadModule("src/hooks/modals/useImageSourceBottomSheet.ts", {
    "react-native": { Platform: { OS: "web" } },
  });
  const mounted = await mountHook(() =>
    loaded.useImageSourceBottomSheet({
      visible: true,
      onClose: () => calls.push("close"),
      onSelect: (source) => calls.push(source),
    }),
  );

  mounted.value.handleSelect("files");
  assert.deepEqual(calls, ["close", "files"]);
  await renderer.act(async () => mounted.value.handleDismiss());
  assert.deepEqual(calls, ["close", "files"]);
  await mounted.unmount();
});

test("malformed base64 is rejected before a profile decode or upload", async () => {
  for (const fileBase64 of ["not base64!", "AA=A", "/9j"]) {
    const picker = makePicker({ fileBase64 });

    await assert.rejects(
      () => picker.pickImage("files", profileOptions),
      /image|read/i,
    );
    assert.equal(picker.calls.decoded.length, 0);
  }
});

test("native file reader checks the physical cached-file size before allocating base64", async () => {
  let fileSize = 43;
  let reads = 0;
  const uris = [];
  const loaded = loadModule("src/utils/readImageFile.ts", {
    "expo-file-system": {
      File: class {
        constructor(uri) {
          uris.push(uri);
        }
        get size() {
          return fileSize;
        }
        async base64() {
          reads += 1;
          return jpeg;
        }
      },
    },
  });

  assert.equal(
    await loaded.readImageFile({ uri: "file:///cached.jpg" }, 100),
    jpeg,
  );
  assert.deepEqual(uris, ["file:///cached.jpg"]);
  assert.equal(reads, 1);

  for (const invalidSize of [undefined, Number.NaN, 0, 101]) {
    fileSize = invalidSize;
    await assert.rejects(
      () => loaded.readImageFile({ uri: "file:///cached.jpg" }, 100),
      /image|read/i,
    );
  }

  assert.equal(reads, 1);
});

test("web file reader validates browser file size and actual bytes before conversion", async () => {
  let conversions = 0;
  class Reader {
    readAsDataURL() {
      conversions += 1;
      this.result = "data:image/jpeg;base64," + jpeg;
      this.onload();
    }
  }
  const loaded = loadModule(
    "src/utils/readImageFile.web.ts",
    {},
    { FileReader: Reader, Blob },
  );
  const file = {
    size: 43,
    arrayBuffer: async () => Buffer.from(jpeg, "base64").buffer,
  };
  const actualBytes = Buffer.from(jpeg, "base64");
  file.arrayBuffer = async () =>
    actualBytes.buffer.slice(
      actualBytes.byteOffset,
      actualBytes.byteOffset + actualBytes.byteLength,
    );

  assert.equal(
    await loaded.readImageFile({ uri: "blob:photo", file }, 100),
    jpeg,
  );
  assert.equal(conversions, 1);

  await assert.rejects(
    () =>
      loaded.readImageFile(
        { uri: "blob:photo", file: { ...file, size: 101 } },
        100,
      ),
    /image/i,
  );
  await assert.rejects(
    () =>
      loaded.readImageFile(
        {
          uri: "blob:photo",
          file: { size: 1, arrayBuffer: async () => new ArrayBuffer(101) },
        },
        100,
      ),
    /image/i,
  );
  await assert.rejects(
    () => loaded.readImageFile({ uri: "blob:photo" }, 100),
    /image/i,
  );
  assert.equal(conversions, 1);
});

const mountProfile = async (options = {}) => {
  const uploads = [];
  const updates = [];
  const removed = [];
  const sources = [];
  const alerts = [];
  const refreshes = [];
  const session = { user: { id: "profile-owner" } };
  const selectedImage = {
    uri: "file:///avatar.png",
    base64: png,
    contentType: "image/png",
  };
  const loaded = loadModule(
    "src/features/app/profile-details/useProfileDetails.ts",
    {
      "react-native": {
        Alert: { alert: (...argumentsList) => alerts.push(argumentsList) },
      },
      "expo-router": { router: {} },
      "@/src/hooks/useAuth": {
        useAuth: () => ({
          session,
          user: {
            first_name: "Maria",
            last_name: "Cruz",
            profile_image_path: "profile-images/profile-owner/original.jpg",
          },
          fetchUserData: async (currentSession) =>
            refreshes.push(currentSession),
        }),
      },
      "@/src/utils/pickImage": {
        pickImage: async (source, pickerOptions) => {
          sources.push({ source, pickerOptions });

          return options.pick ? options.pick() : selectedImage;
        },
      },
      "@/src/utils/getErrorMessage": {
        getErrorMessage: (error, fallback) => error?.message || fallback,
      },
      "@/src/config/supabaseClient": {
        supabase: {
          storage: {
            from: (bucket) => ({
              upload: async (filePath, bytes, uploadOptions) => {
                uploads.push({ bucket, filePath, bytes, uploadOptions });

                return { error: null };
              },
              remove: async (paths) => {
                removed.push(...paths);
                return { error: null };
              },
            }),
          },
          from: (table) => ({
            update: (values) => ({
              eq: async (column, userId) => {
                updates.push({ table, values, column, userId });

                return {
                  error: options.updateError
                    ? { message: "Profile update failed." }
                    : null,
                };
              },
            }),
          }),
        },
      },
    },
  );
  const mounted = await mountHook(loaded.useProfileDetails);

  return { mounted, uploads, updates, removed, sources, alerts, refreshes };
};

test("profile sources stage a crop and upload only after crop approval", async () => {
  const profile = await mountProfile();
  await renderer.act(async () =>
    profile.mounted.value.handleSelectImageSource("files"),
  );
  assert.equal(profile.sources[0].source, "files");
  assert.equal(profile.uploads.length, 0);
  assert.equal(profile.mounted.value.cropInput.uri, "file:///avatar.png");
  await renderer.act(async () =>
    profile.mounted.value.handleCropImage({
      uri: "file:///cropped.jpg",
      base64: jpeg,
      contentType: "image/jpeg",
    }),
  );
  assert.equal(profile.mounted.value.cropInput, null);
  assert.equal(profile.mounted.value.pendingImage.uri, "file:///cropped.jpg");
  assert.equal(profile.uploads.length, 0);
  await renderer.act(async () => profile.mounted.value.handleApproveImage());
  assert.equal(profile.uploads.length, 1);
  assert.equal(profile.uploads[0].bucket, "users");
  assert.equal(profile.uploads[0].uploadOptions.contentType, "image/jpeg");
  assert.deepEqual(profile.removed, [
    "profile-images/profile-owner/original.jpg",
  ]);
  assert.equal(profile.refreshes.length, 1);
  await profile.mounted.unmount();
});

test("cancelled crop and cancelled preview never write storage", async () => {
  const profile = await mountProfile();
  await renderer.act(async () =>
    profile.mounted.value.handleSelectImageSource("gallery"),
  );
  await renderer.act(async () => profile.mounted.value.cancelCrop());
  assert.equal(profile.mounted.value.cropInput, null);
  await renderer.act(async () =>
    profile.mounted.value.handleSelectImageSource("files"),
  );
  await renderer.act(async () =>
    profile.mounted.value.handleCropImage({
      uri: "file:///cropped.jpg",
      base64: jpeg,
      contentType: "image/jpeg",
    }),
  );
  await renderer.act(async () => profile.mounted.value.cancelPendingImage());
  assert.equal(profile.mounted.value.pendingImage, null);
  assert.equal(profile.uploads.length, 0);
  await profile.mounted.unmount();
});

test("failed profile update removes the new file and retains the preview for retry", async () => {
  const profile = await mountProfile({ updateError: true });
  await renderer.act(async () =>
    profile.mounted.value.handleCropImage({
      uri: "file:///cropped.jpg",
      base64: jpeg,
      contentType: "image/jpeg",
    }),
  );
  await renderer.act(async () => profile.mounted.value.handleApproveImage());
  assert.equal(profile.uploads.length, 1);
  assert.deepEqual(profile.removed, [profile.uploads[0].filePath]);
  assert.ok(profile.mounted.value.pendingImage);
  assert.equal(profile.refreshes.length, 0);
  await profile.mounted.unmount();
});

test("crop rectangle follows drag and zoom within the image bounds", async () => {
  const loaded = loadModule("src/utils/profileImageCrop.ts", {
    "expo-image-manipulator": {
      ImageManipulator: {},
      SaveFormat: { JPEG: "jpeg" },
    },
  });
  const dimensions = { width: 800, height: 600 };
  const centered = loaded.getCropRectangle(dimensions, 300, 1, { x: 0, y: 0 });
  assert.deepEqual(plain(centered), {
    originX: 100,
    originY: 0,
    width: 600,
    height: 600,
  });
  const zoomed = loaded.getCropRectangle(dimensions, 300, 2, { x: 50, y: -80 });
  assert.equal(zoomed.width, 300);
  assert.ok(
    zoomed.originX >= 0 && zoomed.originX + zoomed.width <= dimensions.width,
  );
  assert.ok(
    zoomed.originY >= 0 && zoomed.originY + zoomed.height <= dimensions.height,
  );
});

test("profile crop writes a square JPEG and returns the cropped bytes", async () => {
  const calls = [];
  const loaded = loadModule("src/utils/profileImageCrop.ts", {
    "expo-image-manipulator": {
      SaveFormat: { JPEG: "jpeg" },
      ImageManipulator: {
        manipulate(uri) {
          calls.push({ uri });

          return {
            crop(rectangle) {
              calls.push({ rectangle });
            },
            async renderAsync() {
              return {
                async saveAsync(options) {
                  calls.push({ options });

                  return { uri: "file:///cropped.jpg", base64: jpeg };
                },
              };
            },
          };
        },
      },
    },
  });
  const result = await loaded.cropProfileImage(
    { uri: "file:///source.png", base64: png, contentType: "image/png" },
    { width: 800, height: 600 },
    300,
    1,
    { x: 0, y: 0 },
  );

  assert.equal(calls[0].uri, "file:///source.png");
  assert.equal(calls[1].rectangle.width, calls[1].rectangle.height);
  assert.deepEqual(plain(calls[2].options), {
    base64: true,
    compress: 0.8,
    format: "jpeg",
  });
  assert.equal(result.uri, "file:///cropped.jpg");
  assert.equal(result.contentType, "image/jpeg");
  assert.equal(result.base64, jpeg);
});
