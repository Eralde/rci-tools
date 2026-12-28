[English](README.md) | **Русский**

# `@rci-tools/interfaces`

Библиотека на TypeScript для взаимодействия с сетевыми интерфейсами устройств
Keenetic / Netcraze через REST Core Interface. Преобразует ответы API устройства
в типизированные сущности.

## Установка

Установите пакет вместе с его peer-зависимостью `@rci-tools/core` и `rxjs`
для API-запросов:

```sh
npm install @rci-tools/interfaces @rci-tools/core rxjs
```

<a name="quick-start"></a>

## Быстрый старт

Передайте настроенный [`RciManager`](https://github.com/Eralde/rci-tools/tree/master/packages/core#readme) и `DeviceProfile`, собранный по описанию
в разделе [Профиль устройства](#device-profile):

```typescript
import { firstValueFrom } from "rxjs";
import type { RciManager } from "@rci-tools/core";
import {
    createEntityModel,
    fromResults,
    snapshotQueries,
    type DeviceProfile,
} from "@rci-tools/interfaces";

const readMac = async (
    rci: RciManager,
    runtime: DeviceProfile,
): Promise<string | null | undefined> => {
    // `rci` is a core RciManager: https://github.com/Eralde/rci-tools/tree/master/packages/core#readme
    // `runtime` comes from the device profile.
    const model = createEntityModel({ runtime: () => runtime });
    const queries = snapshotQueries(runtime);
    const replies = await firstValueFrom(rci.queue(queries));
    const results = Object.fromEntries(
        queries.map((query, index) => [query.key, replies[index]]),
    );
    const collection = model.fromResponses(fromResults(results));

    return collection.get("GigabitEthernet0")?.getCurrentMac();
};
```

## Публичный API

Пути к исходникам в этом README относятся к репозиторию и не входят в npm-пакет.

Корень пакета экспортирует явный список сущностей из `src/index.ts`. В него
входят имена, описанные в документации, используемые известными потребителями
или указанные в сигнатурах публичных типов. Вспомогательные функции и детали
реализации остаются внутренними. Список runtime-экспортов и типовой API
проверяют `src/public-api.test.ts` и `src/public-api.test-d.ts`.

## Модель интерфейсов

Каждая сущность в коллекции представляет один сетевой интерфейс на устройстве.
Общие для всех интерфейсов свойства, например `name`, `description`
и `collection`, находятся в `InterfaceEntity` и её подклассах. Текущее
состояние читают методы `getCurrentMac()` и `getStatus()`. Настройки сущности
остаются у неё, например `ap.hideSsid`.

У каждого интерфейса есть настройки `up` и `securityLevel`.
`securityLevel.readConfig()` возвращает `'private'`, `'protected'`, `'public'`
или `null`, если уровень не сохранён. Уровень можно заменить, но нельзя убрать.
`isPublic()` показывает, действует ли сейчас уровень `public`. Будьте осторожны:
с уровнем `public` у домашней сети можно потерять доступ к устройству, а уровень
`private` у подключения к интернету может открыть устройство для доступа из
интернета.

Класс сущности выбирается по приоритету правила. У текущих встроенных типов
приоритет 100 и выше, поэтому для их настройки используйте
`replaceEntityClass()`. Новые встроенные типы получают приоритет между 0 и 1.
Класс плагина выбирается перед более поздним встроенным классом; без
подходящего правила выбирается класс пакета.

<a name="device-profile"></a>

### Профиль устройства

`DeviceProfile` &mdash; данные об устройстве, которые библиотеке передаёт приложение,
использующее её. Передайте `DeviceProfile` в `snapshotQueries(runtime)`
и в `createEntityModel({runtime: () => runtime})`; модель запрашивает актуальные
данные, когда они ей нужны. В объекте три поля:

- `mode`: текущий режим работы устройства; `isInRouterMode()` проверяет,
  совпадает ли он с `'router'`
- `components`: имена компонентов со значениями типа boolean. При поиске имя
  приводится к нижнему регистру
- `features`: имена аппаратных возможностей устройства со значениями типа boolean.
  При поиске используется указанное имя, например `wpa3`

Приложение собирает этот объект из данных устройства. Примеры `readRuntime()`
и `toFlags()` есть в [демо на Node.js](https://github.com/Eralde/rci-tools/blob/master/examples/simple-nodejs-demo/src/vlan.demo.ts). Демо читает текущий режим
из `show.system.mode`, а списки компонентов и аппаратных возможностей
через запятую &mdash; из `show.version` (`ndw.components` и `ndw.features`),
и присваивает каждому имени `true`. Пакет не экспортирует функцию для сборки
`DeviceProfile`. Модель использует внутренние ID `WifiMaster0` для основного
радиомодуля Wi-Fi 2,4 ГГц и `Bridge0` для домашнего сегмента.

Общее поведение задают capabilities, сохранённые под соответствующим ключом:

| Capability                | Свойство сущности | Примеры                                                           |
| ------------------------- | ----------------- | ----------------------------------------------------------------- |
| `Ipv4`                    | `ip`              | `address`, `mtu`, `dns`, `gateway`                                |
| `Isp`                     | `isp`             | `global`, `standby`, `getCurrentPriority()`, `isDefaultGateway()` |
| `Igmp`                    | `igmp`            | `upstream`, `downstream`                                          |
| `Ipv6`                    | `ipv6`            | `address`, `prefix`, `dns`                                        |
| `Roles`                   | `roles`           | `own`, `getRoles()`, `getRoleOwner()`, `hasRole()`                |
| `Wifi`                    | `wifi`            | `band`, `ssid`, `encryption`, `psk`, `getEncryptionMode()`        |
| `Mobile`                  | `mobile`          | `apn`, `cellularMode`, текущее состояние модема и SIM             |
| `DslLink`                 | `dsl`             | операции связанных DSL / IPVC                                     |
| `Include`                 | `include`         | поля списка и `getIncludedEntities()`                             |
| `Mac`                     | `mac`             | сохранённый `address`, `makeCloneQueries()`                       |
| `Deletable` / `Creatable` | `lifecycle`       | запросы создания и удаления                                       |
| `Wireguard`               | `wireguard`       | `getCurrentPublicKey()`, `listenPort`, `peers`                    |

Сохранённый флаг роуминга — поле сущности `roaming`.

`roles.own` — сохранённый список объектов `{role, ifor?}`. Методы `getRoles()`,
`hasRole()`, `hasAnyRole()`, `getRoleOwner()` и `hasRoleOwner()` описывают роли
интерфейса. Порт может получать роли из настроек `ipoe` и `ipvc`; DSL и IPVC
читают своё сохранённое `ipvc.role`. `getRoleOwner()` берёт первую запись с
`ifor`.

Не у каждой сущности есть все capabilities. Перед доступом к необязательной
capability используйте `has()`.

`Isp` требует наличия `Ipv4`. У `CommonEntity` свойство `isp` есть, только если
устройство возвращает трейт `Ip`; проверяйте его с помощью `has()`. Наличие
`isp` само по себе не означает, что интерфейс подключён к интернету. Сохранённое
значение читают через `isp.global.readConfig().isEnabled`.

Для интерфейса с `type: 'Wireguard'` модель создаёт `WireguardEntity`. Он
сохраняет `roles`, `ip`, `isp`, `igmp` и `lifecycle` из `CommonEntity` и
добавляет `ipv6`, записываемый `ip.mtu` и capability `wireguard`.
`getCurrentPublicKey()` и `getCurrentListenPort()` читают текущее состояние;
`listenPort` — сохранённый порт. `wireguard.peers` объединяет пиров из живого
и сохранённого ответов по открытому ключу. Настройки пира — поля: `description`,
`endpoint`, `keepalive` и `allowedAddresses`. У них и у `listenPort` есть
`writeConfig()`; пустая строка в `description` или `endpoint` и `0` в
`keepalive` сбрасывают настройку, а `listenPort` принимает число от 1 до 65535.
Состояние читают методы
`isOnline()`, `isEnabled()`, `getCurrentDescription()`, `getCurrentRxBytes()`,
`getCurrentTxBytes()` и `getCurrentVia()`. Для отсутствующего текста или числа
возвращается `null`, для отсутствующего состояния да/нет — `false`.
`hasSavedSettings()` и `hasLiveState()` показывают, в каком ответе есть пир.
`hasSharedKey()` возвращает только `true` или `false`; не записывайте целиком пир или
сущность в лог.

```typescript
import { WireguardEntity } from "@rci-tools/interfaces";

const vpn = collection.get("Wireguard0");

if (vpn instanceof WireguardEntity) {
    for (const peer of vpn.wireguard.peers) {
        console.log(
            peer.getCurrentDescription() ?? peer.description.readConfig(),
            peer.isOnline(),
            peer.getCurrentRxBytes(),
            peer.getCurrentTxBytes(),
        );
    }
}
```

Несколько настроек пира меняйте одним вызовом:

```typescript
peer.makeChangeQueries({ description: "Laptop", endpoint: "vpn.example.net:51820", keepalive: 25 });
peer.allowedAddresses.addOne({ address: "10.0.0.3", mask: "32" });
peer.makeDeletionQueries();
```

- Если в запросе нет описания пира, устройство его стирает. Поэтому в запросе
  на любое изменение есть и текущее описание. Если вы собираете в один запрос
  изменения отдельных полей, ставьте `description.writeConfig()` последним.
- `allowedAddresses.setAll()` и `allowedAddresses` в `makeChangeQueries()`
  заменяют весь список. Маска для IPv4 — `255.255.255.0` или `24`, для IPv6 —
  длина префикса.
- `sharedKey` в `makeChangeQueries()` задаёт общий ключ, `null` удаляет его,
  а пустая строка не принимается.
- `wireguard.makePrivateKeyQueries({ privateKey })` задаёт закрытый ключ; без
  аргументов устройство создаёт новый. Старый ключ прочитать нельзя, а на других
  концах туннеля придётся указать новый открытый ключ.
- Если хотя бы одно значение неверно, метод не возвращает запросов и пишет
  предупреждение в лог.
- Перед изменением прочитайте настройки заново. Если пира успели удалить,
  изменение создаст его снова, но только с изменёнными настройками.
- Не пишите эти запросы в лог: в них могут быть ключи.

Чтобы создать интерфейс, отправьте одним запросом:

```typescript
import { WireguardEntity } from "@rci-tools/interfaces";

const vpn = collection.create(WireguardEntity);
const queries = [
    ...vpn.lifecycle.makeCreationQueries(),
    ...vpn.wireguard.listenPort.writeConfig(51820),
    ...vpn.securityLevel.writeConfig("private"),
    ...vpn.ip.address.writeConfig({ address: "10.0.0.1", mask: "255.255.255.0", dhcp: false }),
    ...vpn.wireguard.makeAddPeerQueries({ publicKey, allowedAddresses: [{ address: "10.0.0.2", mask: "32" }] }),
    ...vpn.up.writeConfig(true),
];
```

Новый интерфейс выключен; у него уровень `public`, свой закрытый ключ и
случайный порт. Записывайте `up` последним, чтобы интерфейс включился уже со
всеми настройками. У черновика нет `isp`: чтобы выходить в интернет через этот
VPN, сохраните конфигурацию, прочитайте данные заново и задайте `isp.global`.

На устройстве ещё не проверено изменение подключённого пира.

### Трейты

`InterfaceTrait` &mdash; трейт из массива `traits` каждого интерфейса в ответе
`show interface`. В `DeviceResponses` он находится в `show[<id>].traits`
и остаётся в сущности как `dto.show.traits`. Трейты описывают тип интерфейса,
например `'Ethernet'`, `'Ip'` или `'Bridge'`.

На выбор класса сущности трейты не влияют: класс выбирается по `show.type`
(см. [Работа с коллекцией](#snapshot-and-reads)). Трейты полезны, когда нужно проверить свойство
интерфейса независимо от его класса: например, у интерфейсов разных классов
может быть трейт `Ip6`, если на них работает IPv6.

Приложение может проверить трейт у сущности обычной коллекции или создать
коллекцию только с сущностями, у которых есть нужный трейт:

```typescript
import {
    createEntityModel,
    type DeviceResponses,
    type DeviceProfile,
} from "@rci-tools/interfaces";

declare const responses: DeviceResponses;
declare const runtime: DeviceProfile;

const model = createEntityModel({ runtime: () => runtime });
const collection = model.fromResponses(responses);

export const hasIpv6 = collection.get("GigabitEthernet0")?.hasTrait("Ip6") ?? false;
export const wifiInterfaces = model.fromResponses(responses, { trait: "Wifi" });
```

`fromResponses(..., {trait})` оставляет только подходящие сущности.
`deviceEntities` каждой сущности берётся из её коллекции, поэтому поиск связей
может не найти сущности, отфильтрованные здесь. Это относится к `getIp46Children()`,
владельцам ролей, `Include` и поиску портов в `IpoeEntity`.

Трейты не связаны с capabilities: capabilities задаёт класс сущности,
и проверяются они через `has()`.

<a name="reading-from-a-device"></a>

## Получение данных с устройства

В [быстром старте](#quick-start) показано, как создать коллекцию, получив ответ от API устройства.
`snapshotQueries(runtime)` возвращает совместимые с core запросы; у каждого есть
ключ результата (`key`) и группа (`group`). Отправьте запросы одним пакетом,
сопоставьте ответы по `key` и передайте их в `fromResults()`
и `model.fromResponses()`. Если приложение уже читает эти ответы для другой
части UI, передайте те же объекты под теми же ключами:

| Ключ   | Группа   | Ответ                                 |
| ------ | -------- | ------------------------------------- |
| `show` | `live`   | `show.interface` с `details: "yes"`   |
| `sc`   | `config` | `show.sc.interface`                   |
| `ipoe` | `config` | `show.sc.interface.ipoe`              |
| `ipvc` | `config` | `show.sc.interface.ipvc` (только DSL) |

`details: "yes"` нужен, чтобы обработчики статусов получали детали по слоям;
приложение, которое создаёт список запросов само, должно передавать тот же аргумент.

Группа `live` содержит текущее состояние соединения и статуса; её можно часто
обновлять. Группа `config` содержит сохранённую конфигурацию; её можно
кэшировать до следующего изменения конфигурации устройства.

Модель только читает переданные ответы и не изменяет их. Поэтому одни
и те же объекты ответов можно передавать в несколько моделей или использовать
в других частях приложения; их можно заранее заморозить (`Object.freeze`),
в том числе рекурсивно.

Чем `show.sc.*` отличается от `show.rc.*` и от `GET rci/...`, описано в разделе
[«Чтение конфигурации через POST-запросы»](https://github.com/Eralde/rci-tools/blob/master/docs/RCI_API.ru.md#32-чтение-конфигурации-через-post-запросы) документации RCI API.

## Объект `InterfaceCollection`

`model.fromResponses()` возвращает `InterfaceCollection`. Она сохраняет порядок
ответов и предоставляет `get(name)`, `entities`, `deviceEntities`, `size`
и итератор. `get()` возвращает сущность устройства или `null`; черновики (сущности,
которых ещё нет на устройстве) есть в `entities` и итераторе, но отсутствуют
в `get()` и `deviceEntities`. У каждой сущности из ответов
одна и та же коллекция в `entity.collection`. Коллекция хранит общие
для сущностей данные `ctx`, `ipoe` и `ipvc`, поэтому их не нужно копировать
в DTO каждой сущности.

<a name="snapshot-and-reads"></a>

## Работа с коллекцией

Коллекция &mdash; это "снимок" сетевых интерфейсов устройства: каждая сущность
построена из ответов, переданных при её создании. Класс сущности модель выбирает
по полю `type` из ответа `show.interface`: например, для `Vlan` создаётся
`VlanEntity`, для `PPPoE` &mdash; `PppoeEntity`, для `Wireguard` &mdash;
`WireguardEntity`, а для неизвестного типа &mdash;
`CommonEntity` (с `ip`, а также с `isp`, если ответ содержит трейт `Ip`).
Интерфейсы, настроенные через прослойку (`ipoe`, `ipvc`), и сегменты (`iseg`)
модель распознаёт по ответам `show.sc.*` раньше, чем по типу. Как добавить свои
правила выбора, описано в разделе [Плагины и расширение](#plugins).

Ценность построения полной коллекции интерфейсов в том, что в ней можно
относительно просто искать связи между разными интерфейсами (и работать
единообразно с каждым элементом коллекции). Например, сущность сама находит
в своей коллекции связанные с ней интерфейсы:

```typescript
import { IpoeEntity, PppoeEntity, SegmentEntity } from "@rci-tools/interfaces";

for (const entity of collection.deviceEntities) {
    if (entity instanceof PppoeEntity) {
        // The interface the PPPoE tunnel runs over.
        const via = entity.getViaEntity();
    }

    if (entity instanceof IpoeEntity) {
        // The port assigned to this internet connection.
        const inetPort = entity.getInetPort();
    }
}

const home = collection.get("Bridge0");

if (home instanceof SegmentEntity) {
    // Wi-Fi access points included in the home segment.
    const accessPoints = home.getAccessPoints();
}
```

Цикл работы с коллекцией выглядит следующим образом:

- читаем данные API и строим коллекцию
- генерируем через методы сущностей запросы на изменение настроек, создаём
  или удаляем сущности
- отправляем запросы на устройство и сохраняем конфигурацию
  (`system configuration save`)
- снова читаем данные из API и строим обновлённую коллекцию

Без сохранения изменения не попадут в новую коллекцию: `fromResponses()` читает
настройки из `show sc interface`, а эти данные обновляются только при сохранении
конфигурации.

## Черновики сущностей

`collection.create()` возвращает черновик новой сущности. Метод принимает
встроенные классы, которые можно создать, и зарегистрированные в `EntityRegistry`
классы приложения со статическим `DEVICE_TYPE` и capability жизненного цикла
`Creatable`; класс без `DEVICE_TYPE` или с `lifecycle` без
`makeCreationQueries()` отклоняется с ошибкой. Свойство `entity.isDraft` равно
`true`; сущности из `fromResponses()` черновиками не являются. Черновики
остаются в `collection.entities`, при необходимости их можно отфильтровать по
свойству `entity.isDraft`.
А в `collection.deviceEntities` находятся только сущности, прочитанные с устройства.
Методы поиска (`get()`, `getEntityByName()`) и поиск связанных интерфейсов
смотрят только в этот список, поэтому черновик они не найдут. При этом
`collection.create()` выбирает имя нового черновика с учётом уже созданных
черновиков, поэтому два черновика не получат одно и то же имя.

Не используйте черновик после отправки запросов на его создание: получите новые
данные с устройства и создайте новую коллекцию; преобразовать черновик
в сохранённую сущность в старом экземпляре коллекции нельзя. Если запросы
создания не отправлялись или устройство отклонило их, удалите черновик
и его дочерние черновики через `collection.discard(draft)`. Метод `discard`
бросает ошибку, если передать ему сущность, прочитанную с устройства.

```typescript
const draft = collection.create(VlanEntity, { parent, index });
const queries = draft.lifecycle.makeCreationQueries();
try {
    await firstValueFrom(rci.execute(queries));
} catch (error) {
    collection.discard(draft);
    throw error;
}
```

### Создание и удаление сущностей

Сущности, которые можно создавать или удалять вручную, предоставляют запросы
жизненного цикла через `lifecycle`:

```typescript
const createQueries = vlan.lifecycle.makeCreationQueries();
const deleteQueries = vlan.lifecycle.makeDeletionQueries();
```

Сущности, конфигурируемые через прослойку (например, `rci/interface/ipoe` <->
`interface.ipoe`), предоставляют статическое свойство `creation`. Его метод
`makeQueries()` принимает модель настроек этого интерфейса:

```typescript
const ipoeQueries = IpoeEntity.creation.makeQueries(ipoeConfig);
const ipvcQueries = IpvcEntity.creation.makeQueries({
    config: ipvcConfig,
    parent: dslEntity,
});
const segmentQueries = SegmentEntity.creation.makeQueries(segmentConfig);
```

У сущности нет объекта `lifecycle`, если её нельзя создавать или удалять этими
операциями.

### Проверка и использование capabilities

`has()` сужает общий тип "элемент коллекции" (`InterfaceEntity`) до типа,
реализующего нужную capability. `With<>` задаёт такой тип. `get()` возвращает
capability или `undefined`; `instanceof` проверяет конкретный класс сущности
или capability.

```typescript
import {
    has,
    Ipv4,
    Mobile,
    SimMobile,
    type InterfaceEntity,
    type With,
} from "@rci-tools/interfaces";

type Ipv4Entity = With<typeof Ipv4>;

export const getIpv4Address = (entity: InterfaceEntity): string | undefined => {
    if (!has(entity, Ipv4)) {
        return undefined;
    }

    return entity.ip.address.readConfig().address;
};

export const getIpv4Entities = (entities: InterfaceEntity[]): Ipv4Entity[] => {
    return entities.filter((entity) => has(entity, Ipv4));
};

export const getCapability = (entity: InterfaceEntity): Ipv4 | undefined => {
    return entity.get(Ipv4);
};

export const isSimMobile = (entity: InterfaceEntity): boolean => {
    return has(entity, Mobile) && entity.mobile instanceof SimMobile;
};
```

Используйте `instanceof` с классом сущности, если поведение зависит
от её конкретного типа, например `entity instanceof VlanEntity`.

### Доступность полей у сущности

Для полей можно задать условия `requires` через `feature()`, `component()`,
`custom()` или `unavailable()`. Должны выполниться все заданные требования.
`field.isAvailable()` возвращает текущий результат. Если поле недоступно,
`writeConfig()` и вспомогательные функции полей будут возвращать пустой массив
`RciQuery[]`.

```typescript
import { StringField, feature } from "@rci-tools/interfaces";

const hostname = new StringField(entity, "hostname", {
    requires: [feature("hostname")],
});
if (hostname.isAvailable()) {
    hostname.writeConfig("device");
}
```

## Запись настроек

Пакет только строит запросы и сам их не отправляет: каждый метод, который
изменяет настройку, возвращает `RciQuery[]`, а запросы вы отправляете своим
клиентом. Метод, который отклонил входные данные, возвращает `[]` и записывает
предупреждение.

**Предупреждение:** `wifi.encryption.writeConfig()` заменяет настройку целиком.
Ему нужен `enable`: вызов без него возвращает `[]` и записывает предупреждение,
а TypeScript его не пропускает. Остальные поля, которых нет в вызове, он
выключает, а сохранённые ключи WEP, которых нет в вызове, удаляет. Поэтому
`{enable: true, wpa3: true}` поверх WPA2 оставляет только WPA3. Если в вызове
`enable: true` и нет ни одного включённого `wpa`, `wpa2`, `wpa3`, `owe` или
ключа WEP в `key`, `writeConfig()` возвращает `[]` и записывает предупреждение,
если только ровно этот объект не сохранён; `patchConfig()` возвращает `[]` и
записывает то же предупреждение, когда его объединённое значение имеет такое
состояние и отличается от сохранённого. Сеть открывает только `enable: false`.
В ответе `readConfig()` может не быть `enable`, это значит «выключено»; чтобы
записать прочитанное обратно, передайте `{...saved, enable: saved.enable === true}`.
Отдельные поля меняйте через `wifi.encryption.patchConfig()`, а режим — через
`makeEncryptionModeQueries()`.

```typescript
import type { GigabitEthernetEntity } from "@rci-tools/interfaces";

declare const entity: GigabitEthernetEntity;

const savedAddress = entity.ip.address.readConfig();
const partialQueries = entity.ip.address.patchConfig({dhcp: true});
const completeQueries = entity.ip.address.writeConfig({
    address: '192.0.2.10',
    mask: '255.255.255.0',
    dhcp: true,
});
```

`writeConfig()` заменяет настройку целиком. Для составной настройки нужны все
обязательные поля: например, `dhcp` для IP-адреса, `comment` для APN и
`profile` для DSL ISP. Если обязательного поля нет, метод возвращает `[]`
и записывает предупреждение. `patchConfig()` есть у составных полей и
сохраняет пропущенные значения. `undefined` и `null` считаются пропущенными.
Передавайте все изменения одной настройки в один вызов `patchConfig()`. Второй
вызов снова начинает с сохранённого значения и возвращает его снова, поэтому
в одном запросе побеждает более поздний вызов. Только `wifi.encryption`
возвращает каждое изменённое поле отдельным запросом. Неизвестные ключи игнорируются с предупреждением. `AuthModel.types` содержит
сохранённые типы аутентификации; пустой список означает автоматический выбор.

`ip.address` включает DHCP только на интерфейсе с признаком `EthernetIp`. На
остальных (туннелях) `dhcp: true` в `patchConfig()` или `writeConfig()`
возвращает `[]` и записывает предупреждение, с адресом или без него;
`dhcp: false` и изменения без `dhcp` дают запросы как раньше. Признаки берутся из
`show interface`, поэтому у интерфейса, созданного через `collection.create()`,
их нет, пока ответ устройства не прочитан заново, и его `dhcp: true` тоже
отклоняется.

Поля списков имеют методы `readConfig()`, `getAll()`, `setAll()`, `addOne()`
и `deleteOne()`. У `include` нет `deleteAll()`; `setAll([])` удаляет элементы
по одному. `getAll()` возвращает значения текстом (для `include` — имена
интерфейсов, для `roles.own` — роли без `ifor`). У `include` и `roles.own`
`setAll(texts)` возвращает запросы только для того, что приходит и уходит;
остальные поля списков заменяют список целиком.

```typescript
import {AccessPointEntity, WIFI_ENCRYPTION} from '@rci-tools/interfaces';

declare const ap: AccessPointEntity;

const mode = ap.wifi.getEncryptionMode();
const queries = ap.wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2});
```

`getEncryptionMode()` возвращает `none`, когда шифрование выключено, и `null`,
когда оно включено, но режим или ключ неизвестен. `makeEncryptionModeQueries()`
сохраняет прежний ключ, если новый не передан. Он возвращает `[]` и записывает
предупреждение, если для режима не хватает ключа, возможности или компонента,
либо если ключ передан в режим, который его не использует. Переход на `none`,
`owe`, `wep` или режим EAP очищает сохранённый ключ. Отправляйте все
возвращённые запросы одним пакетом.

`wifi.encryption.writeConfig()` и `patchConfig()` не проверяют возможность
`wpa3`: `{enable: true, wpa3: true}` на устройстве без WPA3 даёт запросы, которые
выключают WPA2 и включают WPA3; `makeEncryptionModeQueries()` отклоняет режим
WPA3 без этой возможности.

`via.writeConfig(name)` принимает текстовое имя цели; `''` очищает значение.
Другой тип возвращает `[]` с предупреждением.

## Ограничения устройства

| Настройка | Ограничение |
| --- | --- |
| `roles.own` | Хранит объекты `{role, ifor?}`. На портах, DSL и IPVC пакет оставляет его только для чтения: на порту запись не проверялась, а DSL и IPVC берут роль из `ipvc`. Запись проверена на одном устройстве (прошивка 6.00), только для PPTP. |
| Роль, назначенная и другим интерфейсом | Обычное удаление стёрло бы обе записи, поэтому пакет не возвращает запросов и записывает предупреждение. |
| WEP-ключи | Пакет удаляет их по одному, по `id`. Устройство отклоняет `key: {no: true}`. |
| `mac.address` | Сохранённый заводской адрес удалить нельзя. Пока сохранены и фиксированный `mac`, и заводской адрес, действует фиксированный `mac`. |

`mac.address` принимает сохранённую форму целиком: `{mac}`, `{factory}` или `{}`.
Запись `{}` удаляет сохранённый фиксированный адрес; сохранённый заводской
остаётся. Очистка одного заводского адреса не возвращает запросов и записывает
предупреждение.

<a name="interface-status"></a>

## Статус интерфейса

`entity.getStatus()` возвращает статус интерфейса (на момент создания коллекции)
&mdash; `EntityStatusInfo`:

- `status`: ключ из `ENTITY_STATUS` (например, `CONNECTED`, `DISABLED`,
  `FAIL_LINK`, `FAIL_IPV4`, `NO_HANDSHAKE`) или статус приложения из
  `EntityStatusRegistry`. Пакет возвращает ключи, текст выбирает приложение.
- `type`: как показывать статус: `SUCCESS`, `WARNING`, `INFO` или `SPECIAL`.
- `kind`: статус слоя, который определил результат (`running`, `pending`,
  `disabled`, …).
- `details`, `extraInfo` (необязательные): элемент `details`, из которого
  получен статус, и дополнительные данные, например адрес интерфейса.

Статус вычисляется только по ответу `show.interface`: по `summary.layer` (по
одному статусу на слой: `conf`, `link`, `ctrl`, `ipv4`, `ipv6`) и по `details`
(элементы, из которых сложился статус каждого слоя). Без
[`details: "yes"`](#reading-from-a-device) статус будет `UNKNOWN`.

1. Если работают `conf`, `link`, `ctrl` и IPv4 (или у интерфейса нет IP-слоёв,
   как у точки доступа в мосте), результат `CONNECTED`. Интерфейс, подключённый
   только по IPv6, получает `CONNECTED`, когда подключён его дочерний
   интерфейс DS-Lite, MAP-T или CLAT; иначе проверка переходит к шагу 2, и
   если там никто не ответил, статус остаётся `CONNECTED_TO_IPV6`.
2. Иначе слои проверяются по порядку `conf`, `link`, `ctrl`, `ipv4`, `ipv6`,
   работающие слои пропускаются. Неработающий слой пытаются объяснить
   обработчики статуса сущности: например, `DISABLED` для отключённого слоя
   `conf` или `FAIL_LINK`, когда кабель не подключён. Результат — первый ответ.
3. Если ни один обработчик не ответил, результат `UNKNOWN`, а логгер модели
   пишет предупреждение.

Метод `getStatus()` принимает один булевый аргумент: `inheritUnderlyingFailures`
со значением `false` по умолчанию. Если аргументу передано значение `true`,
то при наличии блока `pending` в статусе интерфейса, который описывает сущность,
метод вернет результат обработки этого блока. Блок `pending` содержит данные об
интерфейсе, текущее состояние которого блокирует работы того интерфейса,
для которого мы определяем статус. Пример: порт, у которого нет линка, блокирует
работу IPoE-подключения через этот порт.

## Чтение дополнительных данных

Библиотека также предоставляет примитивы для работы с дополнительными данными,
связанными с сетевыми интерфейсами, &mdash; чтения (`InterfaceRead`). Их результаты
хранятся отдельно от коллекции. Каждое чтение &mdash; объект со свойствами `kind`,
`query(target)` и `parse(reply, target)`. Свойство `kind` принимает значение
`measurement` для изменяющихся данных и `static` для значений, которые меняются
только при замене оборудования.

| Чтение                             | Тип         | Цель              |
| ---------------------------------- | ----------- | ----------------- |
| `interfaceStat`                    | measurement | `InterfaceTarget` |
| `interfaceRrd(attribute, detail?)` | measurement | `InterfaceTarget` |
| `portPhy`                          | static      | `PortEntity`      |

`InterfaceTarget` принимает сущность или объект только с именем, например
`{name: 'GigabitEthernet0/3'}`. `portPhy` принимает только `PortEntity`. Парсеры
принимают ответы типа `unknown` и не выбрасывают исключения на неверной структуре.
`interfaceStat` принимает плоский ответ, обёртку `{stat: ...}` или ответ,
сгруппированный по имени интерфейса. Счётчики &mdash; числа или `null`, если значение
отсутствует или не разбирается; если полей счётчиков нет, результат тоже `null`.
`rxSpeed` и `txSpeed` &mdash; текущие скорости в бит/с.
`interfaceRrd(attribute, detail)` запрашивает `show.interface.rrd` и возвращает
исходную запись для RRD-парсера приложения. `portPhy` запрашивает
`show.interface.ethernet.capabilities` и возвращает максимальное положительное
значение `mdi.phy[].speed` в Мбит/с либо `null`, если подходящей скорости нет.
Пакет не разбирает тики RRD.

`readBatch` создаёт один запрос на имя цели и разбирает ответы в `Map` по имени
интерфейса. Для повторяющихся имён используется первая цель; отсутствующие
и непригодные ответы остаются видны как значения `problem`. `no-reply` означает,
что массив ответов короче списка запросов, `device-error` &mdash; что ошибка указана
в статусе верхнего уровня, а `unrecognized` &mdash; что парсер не смог использовать ответ.
При ошибке сохраняется исходный ответ; разобранное значение имеет приоритет.

```typescript
import { firstValueFrom } from "rxjs";
import { interfaceStat, readBatch } from "@rci-tools/interfaces";

const batch = readBatch(interfaceStat, collection.deviceEntities);
const replies = await firstValueFrom(rci.queue(batch.queries));
const stats = batch.parse(replies);

for (const entity of collection.deviceEntities) {
    const counters = stats.get(entity.name)?.value ?? null;
}
```

## Расширение сущностей

Правила инициализации из этого раздела относятся и к подклассам приложения.
Пакет использует `useDefineForClassFields: true`; для классов приложения
значение задаёт его конфигурация TypeScript.

- Не используйте параметрические свойства в конструкторах сущностей. Объявляйте
  поля класса и инициализируйте их там.
- `InterfaceEntity` устанавливает своё состояние в конструкторе. Состояние
  подкласса задавайте в инициализаторах полей; конструкторы подклассов
  используйте для регистрации обработчиков статуса.
- Если подклассу нужен конструктор, принимайте
  `collection: InterfaceCollection | null` и передавайте все три аргумента
  в `super(dto, ctx, collection)`. Классы для сущностей, настраиваемых
  через прослойки, читают данные коллекции при инициализации полей.
- Инициализаторы полей выполняются в порядке объявления. Они могут читать поля
  базового класса и ранее инициализированные поля того же класса.
- Конструктор capability или поля не должен неявно читать другие поля сущности.
  Передавайте зависимости в аргументах после их инициализации; например,
  создавайте `Isp` с `{ip: this.ip}`.

Используйте `KeyMismatches` и `AssertNever`, чтобы проверить, что каждая
capability сущности находится под своим объявленным ключом. Регистрируйте
подклассы замены также в `EntityRegistry`; иначе проверка ключей и типы
результатов поиска не увидят их специфичные для приложения свойства.

```typescript
import { VlanEntity } from "@rci-tools/interfaces";
import type {
    AssertNever,
    InterfaceEntityType,
    KeyMismatches,
} from "@rci-tools/interfaces";

class AppVlanEntity extends VlanEntity {
    public readonly appVlan = true;
}

declare module "@rci-tools/interfaces" {
    interface EntityRegistry {
        AppVlanEntity: AppVlanEntity;
    }
}

export type AppEntityKeysCheck = AssertNever<
    KeyMismatches<InterfaceEntityType>
>;
```

Проверка выдаёт ошибку типов, если capability записана под другим именем свойства.
Запись в реестре также позволяет проверке `'appVlan' in entity` сузить тип
результата `get()` до `AppVlanEntity`.

Обработчики статуса:

- Реализуйте `LayerProcessor` (`tag`, `layer`, `processedDetails`,
  `processLayer`) и регистрируйте его в конструкторе подкласса через
  `this.plugProcessor()`. Обработчик с `tag`, который уже зарегистрирован в том
  же слое, не добавляется: остаётся первый (один и тот же обработчик может
  зарегистрировать и базовый класс, и подкласс).
- Обработчики вызываются только на шаге 2 из раздела
  [Статус интерфейса](#interface-status).
- Обработчик вызывается, только если статус одного из его `processedDetails`
  совпадает со сводным статусом слоя. Для этого нужен
  [`details: "yes"`](#reading-from-a-device).
- Первый результат, отличный от `null`, завершает поиск; при `null` обработка
  продолжается. Встроенный обработчик `conf` преобразует отключённый слой `conf`
  в `DISABLED`. Слой `conf` проверяется раньше `link`, поэтому этот результат
  завершает поиск до вызова обработчика приложения для `link`.
- Добавляйте статусы приложения в `EntityStatusRegistry`. Например,
  обработчик из
  [`mws.processor.ts`](https://github.com/Eralde/rci-tools/blob/master/packages/interfaces/examples/extension/mws.processor.ts)
  возвращает `MWS_NO_LINK`, когда слой `link` находится в состоянии `pending` и
  у него есть деталь `ethernet` в состоянии `pending`.

### Правила имён

Имя метода или свойства говорит о том, что оно возвращает. В своих классах и
capabilities используйте те же имена.

- **Идентификатор:** свойство только для чтения, которое не меняется:
  `entity.name`, `port.label`, `peer.publicKey`.
- **Настройка:** поле. `readConfig()` возвращает сохранённое значение.
  `writeConfig(value)` записывает его целиком и возвращает `[]`, если оно уже
  сохранено.
- **Часть настройки:** у поля из нескольких значений есть и
  `patchConfig(changes)`. Пропущенное значение, `undefined` и `null` сохраняют
  прежнее значение. Все изменения одной настройки передавайте в один вызов.
- **Список:** `readConfig()`, `getAll()`, `setAll()`, `addOne()` и
  `deleteOne()`.
- **Рассчитанное значение:** ответ, который считается из настроек и не позволяет
  восстановить их обратно: `get<What>()`, без `Current`. Если пакет не может
  ответить, это `null`. Если значение можно записать, построитель называется
  `make<What>Queries()`.
- **Состояние:** то, что устройство сообщило в текущем ответе: `getCurrent<What>()`.
  Значения, которые относятся друг к другу, один метод возвращает обычным
  объектом.
- **Да/нет:** `is…()` для состояния и для ответов о настройках; `has…()`
  спрашивает, есть ли что-то.
- **Дочерние объекты:** свойство только для чтения, созданное один раз, например
  `wireguard.peers`.
- **Другие интерфейсы:** назовите метод по тому, что он возвращает:
  `getViaEntity()`, `getRoleOwner()`. Он возвращает один интерфейс или `null`;
  метод во множественном числе, например `getIncludedEntities()`, возвращает
  список или `[]`.
- **Действия и построители:** `make<What>Queries()`. У действия нет сохранённого
  значения для чтения, например `mac.makeCloneQueries()`.
- **Отсутствующее значение:** состояние — `null`, список — `[]`; число должно
  разбираться целиком, поэтому `'1 000'` — `null` (скорость порта, время
  последнего изменения и DDMI читаются через `parseFloat`). Настройка возвращает
  значение поля по умолчанию. Настоящие `0` и `false` остаются как есть.
- **Исключения:** `getStatus()` и `getTypeInfo()` объединяют настройки и
  состояние. `mobile.isPlugged()` возвращает `true`, если в ответе нет
  `plugged`: устройство считает отключённым только `plugged: no`.
  `peer.hasSharedKey()` заменяет секретный ключ, который пакет никогда не
  возвращает.

<a name="plugins"></a>

## Плагины и расширение `EntityModel`

В `createEntityModel({plugins})` можно передать объекты `ModelPlugin`. Поле
`entities` плагина &mdash; массив резолверов (`EntityResolver`): правил, по которым
модель выбирает класс сущности для интерфейса из ответа устройства. У резолвера
есть функция `match(dto)`, которая решает, подходит ли он к интерфейсу, и класс
`ctor`, который модель создаст в этом случае. Так приложение может создавать
свои классы сущностей, например `MwsMobileEntity` для интерфейсов типа `MwsMobile`.
`id` резолвера плагина не должен совпадать с ID встроенного резолвера.

Приоритеты резолверов плагинов &mdash; от 1 до 99; они проверяются по убыванию.
Текущие встроенные типы используют приоритет 100 и выше, резервный
`CommonEntity` &mdash; 0. Новые встроенные типы получают приоритет между 0 и 1,
поэтому резолвер плагина побеждает для них; для текущих встроенных типов
используйте `replaceEntityClass()`. Если два плагина задают резолверам
одинаковый `id`, резолвер более позднего плагина заменяет предыдущий.

Класс приложения, заменяющий неизвестный тип из `CommonEntity`, должен сохранить
`isp`, если устройство сообщает трейт `Ip`.

Используйте `replaceEntityClass(Base, Sub)` в `ModelPlugin.replace`, чтобы
модель создавала `Sub` везде, где должна создать именно `Base`. `Sub` должен
наследовать `Base`; это проверяется при вызове `replaceEntityClass()`,
а не компилятором. Для DSL есть несколько встроенных путей разрешения, и каждый
создаёт `DslEntity`, поэтому одной замены достаточно:

```typescript
import {
    createEntityModel,
    DslEntity,
    replaceEntityClass,
} from "@rci-tools/interfaces";
import type { ModelPlugin, DeviceProfile } from "@rci-tools/interfaces";

class AppDslEntity extends DslEntity {
    public readonly appDsl = true;
}

const appPlugin: ModelPlugin = {
    name: "app",
    replace: [replaceEntityClass(DslEntity, AppDslEntity)],
};

declare const runtime: DeviceProfile;

export const model = createEntityModel({
    runtime: () => runtime,
    plugins: [appPlugin],
});
```

`createEntityModel()` выбрасывает ошибку, если два плагина заменяют один класс,
один плагин указывает его дважды или ни один резолвер и ни одна другая замена
не создают этот базовый класс.

Замена действует только на резолверы, у которых конструктор совпадает с `Base`;
другие классы она не меняет. Например, VLAN, который встроенный резолвер
распознал как IPoE-подключение, останется `IpoeEntity` после замены `VlanEntity`.
Если одинаковое поведение поля нужно обоим классам, создайте одну capability
и подключите её через `use()` в обоих подклассах.

Модель применяет замену и к черновикам: `collection.create(VlanEntity)` создаёт
класс-замену. Тип результата остаётся `VlanEntity`; вызывайте
`collection.create(AppVlanEntity)`, если предполагается использовать именно
свойства `AppVlanEntity`.

Приложение может добавить сущности, типы интерфейсов и статусы через объединение
объявлений. Разместите один такой блок в файле плагина. Если сущность объявляет
`roles`, задайте ему тип `Roles`; иначе TypeScript может сообщить об ошибке
циклического вывода типа. В
[примере расширения](https://github.com/Eralde/rci-tools/tree/master/packages/interfaces/examples/extension)
есть `MwsMobileEntity`, `AppVlanEntity` со своим полем, capability `Mws` и
статус `MWS_NO_LINK`; тесты используют образцы ответов. Обработчик статуса
находится в `mws.processor.ts`.

```typescript
import { replaceEntityClass, VlanEntity } from "@rci-tools/interfaces";
import type {
    EntityResolver,
    EntityStatus,
    ModelPlugin,
} from "@rci-tools/interfaces";
import { AppVlanEntity } from "./app-vlan.entity";
import { MwsMobileEntity } from "./mws-mobile.entity";

declare module "@rci-tools/interfaces" {
    interface EntityRegistry {
        MwsMobileEntity: MwsMobileEntity;
        AppVlanEntity: AppVlanEntity;
    }

    interface InterfaceTypeRegistry {
        MwsMobile: true;
    }

    interface EntityStatusRegistry {
        MWS_NO_LINK: true;
    }
}

export const mwsMobileResolver: EntityResolver = {
    id: "app:mws-mobile",
    priority: 50,
    match: (dto) => dto.show["type"] === "MwsMobile",
    ctor: MwsMobileEntity,
};

export const appPlugin: ModelPlugin = {
    name: "app",
    entities: [mwsMobileResolver],
    replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
};

export const appStatus: EntityStatus = "MWS_NO_LINK";
```

Добавляйте в `EntityRegistry` каждую сущность приложения и каждый подкласс-замену.
Без такой записи проверка ключей не проверяет подкласс-замену, а `get()`
не сужает тип до него; компилятор не может потребовать эту запись. Её отсутствие
не всегда вызывает ошибку типа в `ctor`: реестр проверяется структурно, и класс
с формой `CommonEntity` может подойти без регистрации. Всё равно зарегистрируйте
его, а затем добавьте резолвер или замену, чтобы модель создавала этот класс.
Объединение объявлений меняет типы при компиляции, но не устанавливает резолвер
или обработчик статуса во время выполнения.

Реестры расширяют типы во всей программе TypeScript, а не для отдельной модели.
Если программа и импортирует пакет, и подключает его через `require`, она видит
отдельные реестры для ESM и CommonJS. Для статуса приложения также нужен текст
или другая резервная обработка там, где приложение показывает статусы.

<a name="interface-type"></a>

## Тип интерфейса

`entity.type` &mdash; тип интерфейса из ответа устройства (`show.type`), например
`'GigabitEthernet'`, `'Vlan'` или `'PPPoE'`. Известные пакету значения
перечисляет тип `DeviceInterfaceType`; приложение может добавить свои
через `InterfaceTypeRegistry` (см. [Плагины и расширение](#plugins)). Устройство может
вернуть тип, которого пакет не знает, поэтому `entity.type` объявлен
как `DeviceInterfaceType | string`.

Одно подключение, которое пользователь видит как одно целое, на устройстве часто
состоит из нескольких интерфейсов, работающих друг над другом. Например,
подключение к интернету по PPPoE &mdash; это туннель `PPPoE` поверх порта, на котором
настроен IP (прослойка IPoE). Если поверх подключения работает MAP-T, DS-Lite
или CLAT, добавляется ещё один уровень. `entity.type` описывает только один уровень,
поэтому по нему нельзя понять, как устроено подключение целиком.

`getTypeInfo()` возвращает цепочку уровней в массиве `parts`: части идут
от нижнего уровня к верхнему.

| Подключение                       | `parts`             |
| --------------------------------- | ------------------- |
| IP прямо на порту или VLAN (IPoE) | `['ipoe']`          |
| PPPoE через порт                  | `['ipoe', 'PPPoE']` |
| MAP-T поверх IPoE                 | `['ipoe', 'MapT']`  |
| IPVC на DSL-линии                 | `['ipvc']`          |

Части возвращаются отдельными строками, а не готовой подписью, чтобы приложение
само решало, как их показать: перевести каждую часть своим словарём, соединить
в подпись вроде «IPoE / PPPoE» или показать только верхний уровень.

Нижние уровни попадают в `parts` только у подключения к интернету. Туннель
без этой роли, например VPN-клиент, возвращает только свой тип: нижний интерфейс
для него &mdash; просто транспорт. Порты коммутатора и VLAN возвращают `ipoe`,
а не `GigabitEthernet` или `Vlan`: для подключения важно, что IP настроен прямо
на Ethernet, а не какой это порт.

Кроме значений `DeviceInterfaceType`, в `parts` встречаются имена прослоек
`INTERLAYER_NAME` (`ipoe`, `ipvc`) и особые типы `CUSTOM_INTERFACE_TYPE`
для встроенных модемов. Что возвращают разные сущности:

| Сущность                                                 | `parts`                                               |
| -------------------------------------------------------- | ----------------------------------------------------- |
| порт коммутатора, VLAN, IPoE                             | `['ipoe']`                                            |
| IPVC; DSL или мост, у которых IPVC подключён к интернету | `['ipvc']`                                            |
| туннель с ролью подключения к интернету                  | части интерфейса, через который он работает, свой тип |
| встроенный модем                                         | `['INTERNAL_QMI_MODEM']` или `['INTERNAL_LTE_MODEM']` |
| остальные                                                | `[entity.type]`                                       |

Строка, неизвестная пакету, может оказаться в любой позиции `parts`. Поэтому
перед поиском подписи в полном `Record<EntityTypePart, string>` проверяйте ключ:

```typescript
import type {
    EntityTypePart,
    InterfaceEntityType,
} from "@rci-tools/interfaces";

declare const labels: Record<EntityTypePart, string>;

const getPartLabel = (part: string): string => {
    return part in labels ? labels[part as EntityTypePart] : part;
};

export const getTypeLabel = (entity: InterfaceEntityType): string => {
    return entity.getTypeInfo().parts.map(getPartLabel).join(" / ");
};
```

## Переход с 0.2.x на 0.3.0

Строки получены сравнением экспортируемых имён и публичных членов собранных
деклараций 0.2.4 и 0.3.0.

Три изменения затрагивают почти любой код:

- Пропущенное текущее состояние — `null`, а не `''`, `0`, `-1` или `'undefined'`;
  пропущенный список — `[]`.
- `writeConfig()` принимает все значения настройки. Чтобы изменить одно,
  вызовите `patchConfig()`.
- Класс плагина выбирается раньше более позднего встроенного класса для того же
  типа интерфейса.

| Старое имя | Новое имя | Что меняется |
| --- | --- | --- |
| `rename: string` | `rename: StringField` | Читайте сохранённый текст через `readConfig()`, записывайте через `writeConfig()`. |
| `status.link`, `status.up`, `status.connected` | `isLinkUp()`, `isUp()`, `getStatus()` | `isLinkUp()` и `isUp()` отвечают да или нет. `getStatus()` возвращает сведения о статусе; `status.connected` удалён. |
| `getIndex()` | `index` | Свойство только для чтения: число или `null`. |
| `getCurrentMac()`, `getCurrentAddress()`, `getCurrentMask()`, `getCurrentOpmode()`, `getCurrentSource()`, `getCurrentDestination()`, `getCurrentSsid()`, `getCurrentPhone()`, `getCurrentImei()`, `getCurrentModemName()`, `getCurrentStandard()`, `getCurrentApn()`, `getCurrentOperatorName()`, `getCurrentSignalLevel()` | те же имена | Возвращают `null` вместо `''`, `0` или `-1`, если в ответе нет значения, оно пустое или неверное. `getCurrentAddresses()` возвращает `[]`. |
| `getMasterEntity()`, `getParentDslEntity()` | те же имена | Возвращают `null`, если такого интерфейса нет. |
| `getGroup()`, `getUptime()`, `usedby` | `getCurrentGroup()`, `getCurrentUptime()`, `getCurrentUsedBy()` | При отсутствии текста или числа возвращается `null`; used-by всегда список строк. |
| `link`, `medium`, `sfp` порта | `getCurrentLink()`, `getCurrentMedium()`, `getCurrentSfp()` | Для текущих значений используются методы; при отсутствии SFP возвращается `null`. |
| `getLabel()`, `getSwitchId()`, `isCablePlugged()` порта | `label`, `switchId`, `isLinkUp()` | `label` и `switchId` — свойства только для чтения; состояние линии — `isLinkUp()`. |
| `isCableDown()`, `isCableDiagnosticsAvailable()` DSL | `!isCablePlugged()`; удалён | `isCableDown()` был противоположностью `isCablePlugged()`. `isCableDiagnosticsAvailable()` всегда возвращал `false`. |
| `IpvcEntity.parentDslId` | `entity.dsl.getParentDslEntity()?.name` | Метод возвращает родительский интерфейс DSL или `null`, если его нет в коллекции. |
| `roles.getChangeRoleQuery(roles)` | `roles.own.setAll(roles)` | Возвращает запросы только для добавленных и убранных ролей, а не для всего списка. На порту, DSL и IPVC не возвращает запросов. |
| `getIncludeQueries(id)`, `getExcludeQueries(id)` | `include.addOne()`, `deleteOne()`, `setAll()` | Методы добавляют или удаляют один элемент; `setAll()` возвращает запросы только для различий. |
| `getScalarList()`, `setScalarList()` полей списков | `getAll()`, `setAll()` | То же поведение под более короткими именами. |
| `getSubnetString()`, `getSubnetSize()` | `getCurrentSubnet()`, `getCurrentPrefixLength()` | Читают только текущее состояние; при пропуске или ошибке возвращается `null`. |
| `hasConflictWith()` | `getConflictEntity()` | Возвращает найденную IPv4-сущность или `null`. |
| `getPriority()` | `getCurrentPriority()` | При пропуске или ошибке возвращает `null`; настоящее число 0 сохраняется. |
| `mobile.getConnectionInfo()`, `MobileConnectionInfo` | `getCurrentModemName()`, `getCurrentImei()`, `getCurrentStandard()`, `getCurrentOperatorName()`, `getCurrentApn()`, `mobile.apn.readConfig().apn`, `entity.auth.readConfig()` | Каждое значение читается своим методом. Конструктор `Mobile` больше не принимает `{auth}`. |
| `getSimState()`, `getPinAttemptsCount()` | `getCurrentSimState()`, `getCurrentPinAttempts()` | Особые значения для пропуска заменены на `null`; ноль попыток остаётся нулём. |
| `getSetPinCodeQueries()`, `rebootUsbDevice()` | `makeSetPinCodeQueries()`, `makeUsbPowerCycleQueries()` | Построители команд отклоняют неверный ввод и возвращают пустой список запросов. |
| `isPlugged()` | то же имя | Отключение означает только точное `plugged: 'no'`; пропуск и неизвестное значение означают подключено. |
| `getWebAddress()`, `isInternalModem()` сущности | `getCurrentWebAddress()`, `mobile.isInternalModem()` | Адрес может быть `null`; ответ о модеме находится в `mobile`. |
| `isRoamingEnabled` | `roaming` | Используйте сохранённое поле `BooleanField`. |
| `band()`, `getBand()` | `band` | Диапазон Wi-Fi — свойство. |
| `encryption()`, `getEncryptionQueries()` | `encryption`, `getEncryptionMode()`, `makeEncryptionModeQueries()` | Флаги и WEP-ключи читаются через поле; неизвестный режим — `null`. Режимы EAP распознаются, только если в `DeviceProfile.components` есть `wpa-eap`; аргумента больше нет. |
| `passkeyToShow()`, `wepKeys()`, `defaultWepKey()`, `WepKey`, `WepKeys` | `psk.readConfig()`, `encryption.readConfig().key` | Используйте сохранённые поля; старые методы и типы удалены. |
| `getRemainingDfsCheckDuration()` | `getCurrentRemainingDfsCheckDuration()` | При пропуске или неверном значении возвращается `null`, а не `0`. |
| `getCurrentVlanId()` | `getBoundVlanId()` | Возвращает номер VLAN (`0` для `Vlan0`) или `null`, если имени нет или в нём нет номера. В 0.2.x возвращался текст после `Vlan`, `''` при отсутствии. |
| `mac.readConfig()`, `mac.writeConfig({mode, address})` | `mac.address.readConfig()`, `mac.address.writeConfig()` | `entity.mac` теперь объект с полем `address`. Сохранённая форма — `{mac}`, `{factory}` или `{}` вместо `{mode, address}`: `MANUAL` → `{mac: address}`, `DEFAULT` → `{}`, `CLONE` → `mac.makeCloneQueries()`. `getDefaultValue()` возвращает `{}`. |
| `mac.getCurrentAddress()`, `mac.getCurrentMac()` | `entity.getCurrentMac()` | Адрес, который интерфейс использует сейчас, из текущего ответа; `null`, если его нет. |
| `mac.setAddress(mac)`, `mac.setDefaultAddress()`, `mac.cloneAddress()` | `mac.address.writeConfig({mac})`, `mac.address.writeConfig({})`, `mac.makeCloneQueries()` | Запись уже сохранённого значения не возвращает запросов. |
| `MAC_ADDRESS_MODE`, `MacAddressConfiguration` | удалены; добавлен `MacAddress` | Заводской адрес удалить нельзя; фиксированный `mac` имеет приоритет, пока сохранены оба. |
| `ViaField.setEntity()` | `via.writeConfig(name)` | Передайте имя цели или `''`; неизменившаяся цель не возвращает запрос. |
| `writeConfig(Partial<T>)` | `writeConfig(T)` и `patchConfig(Partial<T>)` | Для полной записи нужны обязательные поля. `patchConfig()` сохраняет пропущенные, `undefined` и `null` значения. |
| Публичный `getValueChangingQuery()` | защищённый `BaseField.getValueChangingQuery()` | Метод удалён из `WritableField`; подклассы могут переопределять защищённый метод. |
| `AuthModel.type`, `AUTH_TYPE.AUTO` | `AuthModel.types`, `[]` | Храните все включённые типы аутентификации; пустой список означает автоматический выбор. |
| Необязательные поля IP/APN/DSL-профиля | обязательные `dhcp`, `comment`, `profile` | `writeConfig()` требует их. |
| `IpoeField.writeConfig(MinimalIpoeModel)` | `writeConfig(NetworkIpoeModel)` | Передайте `inet`, `iptv` и `voip`; создание по-прежнему принимает `MinimalIpoeModel`. |
| `isp.global.order`, `isp.global.isEnabled` | `isp.global.readConfig()` | По умолчанию `isEnabled` равно `false` (было `true`). `{isEnabled: true, order: -1}` даёт автоматический порядок. |
| `connect.readConfig()` USB-модема | то же имя | Читает сохранённую настройку: `false`, если сохранено `connect no`. В 0.2.x читался неверный путь и всегда возвращалось `true`. Запись сохранённого значения не возвращает запрос; 0.2.x возвращал его всегда. |
| `AdjustMssField.getDefaultValue()` | то же имя | Возвращает `false` (было `true`). `readConfig()` не изменился. |
| Публичные `entity` полей и `IpvcField.ipvcConfiguration` | защищённые члены | Читайте настройки через публичные методы поля. |
| `STANDARD_UNKNOWN`, `SIM_CARD_STATE.UNKNOWN` | удалены | Пропущенное состояние — `null`, а не пустое значение enum. |
| `getInetIpvc(): IpvcEntity \| null` | то же имя с `IpvcEntity \| DslEntity \| null` | Корневой DSL-интерфейс может быть сохранённым IPVC для интернета. |
| `collection.create(Class)` | то же имя | Бросает ошибку, если у класса нет статического `DEVICE_TYPE` или у его `lifecycle` нет `makeCreationQueries()`. Принимает и такие классы, зарегистрированные плагином. |
| `CommonEntity` для интерфейса WireGuard | `WireguardEntity` | Проверка на `CommonEntity` больше не находит интерфейсы WireGuard. |
| Собственный член `securityLevel` в классе вашего приложения | переименуйте его | У каждого интерфейса теперь есть поле `securityLevel`, поэтому такой класс не компилируется. |
| `EntityTypePart`, `EntityStatus` | + `'Wireguard'`, + `'NO_HANDSHAKE'` | Полной записи `Record<EntityTypePart, string>` или `Record<EntityStatus, string>` нужны два новых ключа. |
| `roles.getRoles()`, `roles.hasRole()`, `getRoleOwner()`, `isWanPort()` порта | те же имена | Порт из списка IPTV или VoIP отвечает `iptv` или `voip`, а не `inet`, поэтому `isWanPort()` для него `false` (было `true`). Порт IPVC-соединения с ролями `inet,iptv` считается WAN-портом. Порт в нескольких списках имеет несколько ролей. `getRoleOwner()` находит интерфейс `ipoe` для портов IPTV и VoIP; раньше возвращал `null`. |

## Тесты

Запускайте `node_modules/.bin/vitest run` из `packages/interfaces`. Тесты
используют короткие ответы в тестах или типизированный loader
из `src/__fixtures__/loader.ts`; в `src/__fixtures__/README.md` описаны общие
фикстуры.
