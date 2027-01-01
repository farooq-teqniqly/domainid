# Domain IDs

Readable, prefixed identifiers for domain entities, defined the same way in every language the library supports.

## Language

**ID**:
The whole identifier of one entity: a **Prefix**, a hyphen and a **Body**, such as `TASK-7K2QXM9PZT`.
_Avoid_: Key, code, GUID

**Canonical ID**:
The one uppercase form of an **ID**, with no substitutes such as `O` for `0` in its **Body**. Other accepted spellings, such as `task-7k2qxm9pzt`, stand for the same **ID**.
_Avoid_: Normalized ID

**Prefix**:
The part of an **ID** before the hyphen, naming the kind of entity it identifies. It is chosen by a programmer.
_Avoid_: Type code, namespace

**Body**:
The random part of an **ID** after the hyphen, written in Crockford base32.
_Avoid_: Suffix, payload, value

**ID Format**:
The **Prefix** and **Body** length that every **ID** of one kind of entity shares.
_Avoid_: Schema, template, ID type
