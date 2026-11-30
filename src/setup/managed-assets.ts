import { FrictionFailure } from "../domain/failures.js";

const managedAssetDigests: Readonly<Record<string, readonly string[]>> = {
  "claude-rule": [
    "632a3ae057c6f2b2c2e0e99b5449b9330b6620f96aeaed02c4ffd1898564f819",
    "923bb1c3e036a86990b7315a85d900e037a306017e1d43a842207a28001ba121",
    "3ca9a1ac9010677216867f37c5f8d2297cfb7a1ee2ee378137c9f715ba2b5595",
    "da7b11204a2a5c75fe3342e982a00b3d41e2e3305ac9df80c23a0b5f7ba4043c",
    "f784774eed4e6cf70be5c7aa43ca9f0358d17e5f52b52b3aeee884094f16a809",
    "ad93b980ea93bab8e048523eebb455ddedcf88c56437fb8f9df3bc40c24546c4",
    "2935c4d56c026607aaf20366afa0f252e2de43185c4a05bf7a8b83787a766965",
    "68ff648076897f393cd71eec97a9a081723839786660d3e8db5b4c7fcdb73ee8",
    "f781045b0cb9733b43b85d2ccdda53ceca0ea1899b151e3f443d0fc6d51b59df",
  ],
  "friction-review/SKILL.md": [
    "d6f9edeefa5db22a3bfe684bddc922ff1e84cba9acafa14e1f4acbe1e1203910",
    "fb3e1d6926348c35783b6ac3cff688893137622dd7b9dbe6b3004bda601f3116",
    "8bc5ce0d8f8021638669cf09b9875815bce9864bacaa9b694833d41c11aedf77",
  ],
  "friction-review/references/report-format.md": [
    "5171764e4f1b5843bd2b60e05bfc025a5f892c45601c67ba4157a383b351bd4d",
    "942f8ddd254e668e94276417d4feda2daa6ab9bbbe203b5c434b242b93c49b3a",
  ],
  "friction-review/references/review-policy.md": [
    "6abf3cb11f82321c7b8a9a602da17f1047ff40a705824aac84ab95aa8870fdfd",
    "8ff505cf1a7e1164aad123f501ec4f249a7a97699982525224c9b6ece221722c",
    "fba8353e310f64d0f4ede582ed0f527fe578fd41da9c2be39cf06e8fe04cf7db",
  ],
  "friction-fix/SKILL.md": [
    "955d5764fe67626923ca20909fcc8236971d37955e2f0517049cdc2743dfdb41",
    "d6db18672411be2b4f041477d7c1ea83dbdc2e5adc3d1fe688d431c25dd80412",
    "6a5a1de63fea1b76eb8f98f9d5f2abb7219df6846e2647ec40464d32418d1a95",
  ],
  "friction-fix/references/fix-policy.md": [
    "9ec7857e9917d5f5c868606839215b5dccc0f8c23ab32db2eb2aaf1d2d8ace4b",
    "6ed31c8395dcc43b180249d503320adc348d38c9df4938803d44155f539f0d95",
  ],
  "friction-fix/references/verification-policy.md": [
    "ff7c6549c639a66ad3c88a3543356b6f27ef922018aa6a9dcf53962d01c4ea89",
  ],
};

export function knownManagedDigests(assetId: string): readonly string[] {
  const digests = managedAssetDigests[assetId];

  if (digests === undefined) {
    throw new FrictionFailure("internal_error");
  }

  return digests;
}
