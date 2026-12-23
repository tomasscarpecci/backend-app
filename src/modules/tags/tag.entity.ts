import { Entity, Property, ManyToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../shared/db/BaseEntity';
import { New } from '../news/new.entity';

@Entity()
export class Tag extends BaseEntity {
  @Property({ nullable: false, unique: true })
  name!: string;

  @ManyToMany(() => New, (news) => news.tags)
  news = new Collection<New>(this);
}