import { Entity, OneToMany, Cascade, Property, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../shared/db/BaseEntity';
import { New } from '../news/new.entity';

@Entity()
export class Editorial extends BaseEntity {
  @Property({ nullable: false, unique: true })
  nombreFantasia!: string;

  @Property({ nullable: false })
  cuil!: string;

  @Property({ nullable: false })
  razonSocial!: string;

  @OneToMany(() => New, (news) => news.editorial, {
    orphanRemoval: true,
    cascade: [Cascade.REMOVE],
  })
  news = new Collection<New>(this);
}
