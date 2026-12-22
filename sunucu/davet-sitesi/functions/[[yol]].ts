import { istegiKarsila, type Ortam } from '../src/site'

/** Statik dosyalar dışındaki bütün yollar buraya gelir (`public/_routes.json`). */
export const onRequest = ({ request, env }: { request: Request; env: Ortam }): Promise<Response> => istegiKarsila(request, env)
