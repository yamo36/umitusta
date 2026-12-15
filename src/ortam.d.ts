// Testler (Node ortamı) `global` adını kullanır; React Native'de de vardır. tsconfig'in türler listesi
// yalnız jest'i içerdiği için adı burada tanıtırız. @types/node'daki tanımla aynı türdedir.
declare var global: typeof globalThis;
