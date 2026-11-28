/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/mandate.json`.
 */
export type Mandate = {
  "address": "8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi",
  "metadata": {
    "name": "mandate",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Tesorería on-chain para agentes de IA"
  },
  "instructions": [
    {
      "name": "approvePayment",
      "docs": [
        "La firma el CFO (approver), p. ej. desde Phantom vía Pollar SIWS."
      ],
      "discriminator": [
        21,
        123,
        195,
        139,
        107,
        141,
        34,
        187
      ],
      "accounts": [
        {
          "name": "approver",
          "writable": true,
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company",
          "relations": [
            "department",
            "agentPolicy",
            "paymentRequest"
          ]
        },
        {
          "name": "department",
          "writable": true,
          "relations": [
            "agentPolicy",
            "paymentRequest"
          ]
        },
        {
          "name": "agentPolicy",
          "writable": true,
          "relations": [
            "paymentRequest"
          ]
        },
        {
          "name": "paymentRequest",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  118,
                  111,
                  105,
                  99,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "company"
              },
              {
                "kind": "account",
                "path": "payment_request.invoice_hash",
                "account": "paymentRequest"
              }
            ]
          }
        },
        {
          "name": "vendor",
          "relations": [
            "paymentRequest"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "vendorToken",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "createDepartment",
      "discriminator": [
        251,
        22,
        216,
        184,
        233,
        185,
        58,
        65
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company"
        },
        {
          "name": "department",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  101,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "company"
              },
              {
                "kind": "arg",
                "path": "name"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "name",
          "type": "string"
        },
        {
          "name": "budgetPerPeriod",
          "type": "u64"
        },
        {
          "name": "periodSecs",
          "type": "i64"
        }
      ]
    },
    {
      "name": "initCompany",
      "discriminator": [
        4,
        20,
        200,
        152,
        94,
        207,
        211,
        98
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "company",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  109,
                  112,
                  97,
                  110,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "admin"
              }
            ]
          }
        },
        {
          "name": "usdcMint"
        },
        {
          "name": "vault",
          "docs": [
            "Vault = ATA de USDC del PDA de la empresa. Al ser una ATA, cualquiera",
            "(incluido Pollar sendPayment) puede fondearla enviando USDC al PDA."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "company"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "usdcMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "approver",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "registerAgent",
      "discriminator": [
        135,
        157,
        66,
        195,
        2,
        113,
        175,
        30
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company",
          "relations": [
            "department"
          ]
        },
        {
          "name": "department"
        },
        {
          "name": "agentPolicy",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "department"
              },
              {
                "kind": "arg",
                "path": "agent"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "agent",
          "type": "pubkey"
        },
        {
          "name": "limits",
          "type": {
            "defined": {
              "name": "agentLimits"
            }
          }
        }
      ]
    },
    {
      "name": "rejectPayment",
      "discriminator": [
        199,
        215,
        82,
        136,
        197,
        236,
        68,
        26
      ],
      "accounts": [
        {
          "name": "approver",
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company",
          "relations": [
            "paymentRequest"
          ]
        },
        {
          "name": "paymentRequest",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  118,
                  111,
                  105,
                  99,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "company"
              },
              {
                "kind": "account",
                "path": "payment_request.invoice_hash",
                "account": "paymentRequest"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "requestPayment",
      "docs": [
        "La firma el agente; el relayer va como `payer` (renta + fee)."
      ],
      "discriminator": [
        200,
        214,
        181,
        94,
        178,
        84,
        71,
        247
      ],
      "accounts": [
        {
          "name": "payer",
          "docs": [
            "Relayer: paga la renta del PaymentRequest y el fee. No tiene autoridad sobre fondos."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "agent",
          "signer": true,
          "relations": [
            "agentPolicy"
          ]
        },
        {
          "name": "company",
          "relations": [
            "department",
            "agentPolicy"
          ]
        },
        {
          "name": "department",
          "writable": true,
          "relations": [
            "agentPolicy"
          ]
        },
        {
          "name": "agentPolicy",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "department"
              },
              {
                "kind": "account",
                "path": "agent"
              }
            ]
          }
        },
        {
          "name": "vendor",
          "docs": [
            "validar el dueño de vendor_token."
          ]
        },
        {
          "name": "vendorRule",
          "docs": [
            "Opcional: si el proveedor no está permitido no existe la cuenta y el pago",
            "se registra como Rejected(VendorNotAllowed)."
          ],
          "optional": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  101,
                  110,
                  100,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "department"
              },
              {
                "kind": "account",
                "path": "vendor"
              }
            ]
          }
        },
        {
          "name": "paymentRequest",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  105,
                  110,
                  118,
                  111,
                  105,
                  99,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "company"
              },
              {
                "kind": "arg",
                "path": "invoiceHash"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "vendorToken",
          "docs": [
            "Cuenta USDC del proveedor. El relayer agrega antes un",
            "createAssociatedTokenAccountIdempotent para que siempre exista."
          ],
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "invoiceHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "setApprover",
      "discriminator": [
        139,
        202,
        200,
        122,
        109,
        173,
        219,
        116
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "approver",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "setPaused",
      "discriminator": [
        91,
        60,
        125,
        192,
        176,
        225,
        166,
        218
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        },
        {
          "name": "company",
          "writable": true,
          "relations": [
            "department",
            "agentPolicy"
          ]
        },
        {
          "name": "department",
          "writable": true,
          "optional": true
        },
        {
          "name": "agentPolicy",
          "writable": true,
          "optional": true
        }
      ],
      "args": [
        {
          "name": "target",
          "type": {
            "defined": {
              "name": "pauseTarget"
            }
          }
        },
        {
          "name": "paused",
          "type": "bool"
        }
      ]
    },
    {
      "name": "setVendorRule",
      "discriminator": [
        230,
        203,
        166,
        222,
        202,
        51,
        145,
        86
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company",
          "relations": [
            "department"
          ]
        },
        {
          "name": "department"
        },
        {
          "name": "vendorRule",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  101,
                  110,
                  100,
                  111,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "department"
              },
              {
                "kind": "arg",
                "path": "vendor"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "vendor",
          "type": "pubkey"
        },
        {
          "name": "maxPerTx",
          "type": "u64"
        },
        {
          "name": "enabled",
          "type": "bool"
        }
      ]
    },
    {
      "name": "updateAgentLimits",
      "discriminator": [
        222,
        214,
        32,
        3,
        150,
        59,
        89,
        45
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "company"
          ]
        },
        {
          "name": "company",
          "relations": [
            "agentPolicy"
          ]
        },
        {
          "name": "agentPolicy",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "limits",
          "type": {
            "defined": {
              "name": "agentLimits"
            }
          }
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "agentPolicy",
      "discriminator": [
        148,
        193,
        218,
        129,
        21,
        96,
        195,
        77
      ]
    },
    {
      "name": "company",
      "discriminator": [
        32,
        212,
        52,
        137,
        90,
        7,
        206,
        183
      ]
    },
    {
      "name": "department",
      "discriminator": [
        37,
        241,
        253,
        218,
        85,
        156,
        62,
        139
      ]
    },
    {
      "name": "paymentRequest",
      "discriminator": [
        27,
        20,
        202,
        96,
        101,
        242,
        124,
        69
      ]
    },
    {
      "name": "vendorRule",
      "discriminator": [
        208,
        115,
        238,
        36,
        159,
        56,
        208,
        214
      ]
    }
  ],
  "events": [
    {
      "name": "pauseChanged",
      "discriminator": [
        238,
        188,
        213,
        78,
        134,
        209,
        178,
        218
      ]
    },
    {
      "name": "paymentApproved",
      "discriminator": [
        198,
        137,
        113,
        99,
        77,
        210,
        108,
        36
      ]
    },
    {
      "name": "paymentExecuted",
      "discriminator": [
        153,
        165,
        141,
        18,
        246,
        20,
        204,
        227
      ]
    },
    {
      "name": "paymentPending",
      "discriminator": [
        51,
        228,
        157,
        113,
        223,
        197,
        169,
        9
      ]
    },
    {
      "name": "paymentRejected",
      "discriminator": [
        159,
        119,
        12,
        214,
        127,
        192,
        101,
        16
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "unauthorized",
      "msg": "Firmante no autorizado"
    },
    {
      "code": 6001,
      "name": "invalidAmount",
      "msg": "El monto debe ser mayor a cero"
    },
    {
      "code": 6002,
      "name": "invalidName",
      "msg": "El nombre debe tener entre 1 y 32 bytes"
    },
    {
      "code": 6003,
      "name": "invalidLimits",
      "msg": "Límites inválidos: revisa topes, umbral y horas (0-23)"
    },
    {
      "code": 6004,
      "name": "notPending",
      "msg": "El pago no está pendiente de aprobación"
    },
    {
      "code": 6005,
      "name": "paused",
      "msg": "La empresa o el departamento están en pausa"
    },
    {
      "code": 6006,
      "name": "insufficientFunds",
      "msg": "Fondos insuficientes en el vault"
    },
    {
      "code": 6007,
      "name": "insufficientBudget",
      "msg": "Presupuesto del departamento insuficiente"
    },
    {
      "code": 6008,
      "name": "accountMismatch",
      "msg": "La cuenta no pertenece a esta empresa"
    },
    {
      "code": 6009,
      "name": "mathOverflow",
      "msg": "Desbordamiento aritmético"
    },
    {
      "code": 6010,
      "name": "missingPauseTarget",
      "msg": "Falta la cuenta del objetivo de pausa"
    },
    {
      "code": 6011,
      "name": "keyRoleCollision",
      "msg": "Colisión de llaves: admin, approver y agent deben ser distintos y válidos"
    }
  ],
  "types": [
    {
      "name": "agentLimits",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "maxPerTx",
            "type": "u64"
          },
          {
            "name": "maxPerDay",
            "type": "u64"
          },
          {
            "name": "approvalThreshold",
            "type": "u64"
          },
          {
            "name": "hourStartUtc",
            "type": "u8"
          },
          {
            "name": "hourEndUtc",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "agentPolicy",
      "docs": [
        "Permisos de un agente de IA. El agente solo tiene esta llave; nunca tiene USDC.",
        "Semillas: [\"agent\", department, agent]"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "company",
            "type": "pubkey"
          },
          {
            "name": "department",
            "type": "pubkey"
          },
          {
            "name": "agent",
            "type": "pubkey"
          },
          {
            "name": "maxPerTx",
            "type": "u64"
          },
          {
            "name": "maxPerDay",
            "type": "u64"
          },
          {
            "name": "approvalThreshold",
            "docs": [
              "Montos mayores a este valor quedan en PendingApproval."
            ],
            "type": "u64"
          },
          {
            "name": "hourStartUtc",
            "docs": [
              "Ventana horaria en UTC [inicio, fin). Si inicio == fin, opera las 24 horas."
            ],
            "type": "u8"
          },
          {
            "name": "hourEndUtc",
            "type": "u8"
          },
          {
            "name": "dayStart",
            "type": "i64"
          },
          {
            "name": "spentToday",
            "type": "u64"
          },
          {
            "name": "paused",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "company",
      "docs": [
        "Empresa: dueña del vault de USDC. El vault es la ATA de USDC cuyo authority es este PDA,",
        "así que solo el programa puede firmar salidas.",
        "Semillas: [\"company\", admin]"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "approver",
            "docs": [
              "Llave del CFO (Phantom) que aprueba pagos grandes."
            ],
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "type": "pubkey"
          },
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "paused",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "department",
      "docs": [
        "Departamento con presupuesto por periodo.",
        "Semillas: [\"dept\", company, name]"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "company",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "budgetPerPeriod",
            "type": "u64"
          },
          {
            "name": "periodSecs",
            "docs": [
              "Duración del periodo en segundos (0 = el presupuesto nunca se reinicia)."
            ],
            "type": "i64"
          },
          {
            "name": "periodStart",
            "type": "i64"
          },
          {
            "name": "spentInPeriod",
            "type": "u64"
          },
          {
            "name": "paused",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "pauseChanged",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "company",
            "type": "pubkey"
          },
          {
            "name": "target",
            "type": {
              "defined": {
                "name": "pauseTarget"
              }
            }
          },
          {
            "name": "account",
            "type": "pubkey"
          },
          {
            "name": "paused",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "pauseTarget",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "company"
          },
          {
            "name": "department"
          },
          {
            "name": "agent"
          }
        ]
      }
    },
    {
      "name": "paymentApproved",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "payment",
            "type": "pubkey"
          },
          {
            "name": "approver",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "paymentExecuted",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "payment",
            "type": "pubkey"
          },
          {
            "name": "company",
            "type": "pubkey"
          },
          {
            "name": "agent",
            "type": "pubkey"
          },
          {
            "name": "vendor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "invoiceHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "paymentPending",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "payment",
            "type": "pubkey"
          },
          {
            "name": "agent",
            "type": "pubkey"
          },
          {
            "name": "vendor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "paymentRejected",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "payment",
            "type": "pubkey"
          },
          {
            "name": "agent",
            "type": "pubkey"
          },
          {
            "name": "vendor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "reason",
            "type": {
              "defined": {
                "name": "rejectReason"
              }
            }
          }
        ]
      }
    },
    {
      "name": "paymentRequest",
      "docs": [
        "Registro de cada intento de pago. El PDA sale del hash de la factura,",
        "así que la misma factura no se puede registrar (ni pagar) dos veces.",
        "Semillas: [\"invoice\", company, sha256(invoice_id)]"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "company",
            "type": "pubkey"
          },
          {
            "name": "department",
            "type": "pubkey"
          },
          {
            "name": "agentPolicy",
            "type": "pubkey"
          },
          {
            "name": "agent",
            "type": "pubkey"
          },
          {
            "name": "vendor",
            "type": "pubkey"
          },
          {
            "name": "invoiceHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "paymentStatus"
              }
            }
          },
          {
            "name": "reason",
            "type": {
              "defined": {
                "name": "rejectReason"
              }
            }
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "resolvedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "paymentStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "executed"
          },
          {
            "name": "rejected"
          },
          {
            "name": "pendingApproval"
          }
        ]
      }
    },
    {
      "name": "rejectReason",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "none"
          },
          {
            "name": "paused"
          },
          {
            "name": "vendorNotAllowed"
          },
          {
            "name": "overPerTxLimit"
          },
          {
            "name": "overDailyLimit"
          },
          {
            "name": "outsideHours"
          },
          {
            "name": "insufficientBudget"
          },
          {
            "name": "insufficientFunds"
          },
          {
            "name": "rejectedByApprover"
          }
        ]
      }
    },
    {
      "name": "vendorRule",
      "docs": [
        "Proveedor permitido para un departamento.",
        "Semillas: [\"vendor\", department, vendor]"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "department",
            "type": "pubkey"
          },
          {
            "name": "vendor",
            "type": "pubkey"
          },
          {
            "name": "maxPerTx",
            "docs": [
              "Tope propio por pago (0 = sin tope adicional al del agente)."
            ],
            "type": "u64"
          },
          {
            "name": "enabled",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ]
};
