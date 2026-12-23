import { Entity, Property, ManyToOne, ManyToMany, Collection, Rel } from '@mikro-orm/core';
import { BaseEntity } from '../../shared/db/BaseEntity';
import { User } from '../users/user.entity';
import { New } from '../news/new.entity';

@Entity()
export class ReadingList extends BaseEntity {
  @Property({ nullable: false })
  name!: string;

  @ManyToOne(() => User, { nullable: false })
  user!: Rel<User>;

  @ManyToMany(() => New, undefined, { owner: true })
  news = new Collection<New>(this);
}
