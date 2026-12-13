import type { Item } from '../lib/core.ts'
import type { Words } from '../lib/words.ts'

/** 打不开时的说明 */
export function Help({ title, lines, retry }: { title: string; lines: string[]; retry: string }) {
  return (
    <main>
      <h1>{title}</h1>
      <div>
        <ul className="help">
          {lines.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
      <a className="btn" href="">
        {retry}
      </a>
    </main>
  )
}

/** 有几台时选一台 */
export function List({ items, w }: { items: Item[]; w: Words }) {
  return (
    <main>
      <h1>{w.choose}</h1>
      <ul className="list">
        {items.map((x) => (
          <li key={x.tag}>
            {x.off ? (
              <div className="off">
                <div>
                  <b>{x.name}</b>
                  <small>
                    {x.host ? `${x.host} · ` : ''}
                    {x.tag.slice(-4).toUpperCase()}
                  </small>
                </div>
                <span>{w.down}</span>
              </div>
            ) : (
              /* 外网的先到自己的页面确认 */
              <a href={x.kind === 'out' ? `/${x.id}` : x.url}>
                <div>
                  <b>{x.name}</b>
                  <small>
                    {x.host} · {x.tag.slice(-4).toUpperCase()}
                  </small>
                </div>
                <span>{x.kind === 'lan' ? w.home : w.away}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
