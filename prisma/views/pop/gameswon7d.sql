SELECT
  `pop`.`user`.`id` AS `userId`,
  `pop`.`user`.`wallet` AS `wallet`,
  `pop`.`userprofile`.`name` AS `name`,
  IFNULL(`gw`.`gamesWon`, 0) AS `amount`,
  IFNULL(`gw`.`createdAt`, `pop`.`user`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`user`
      LEFT JOIN (
        SELECT
          `pop`.`credit`.`userId` AS `userId`,
          count(0) AS `gamesWon`,
          `pop`.`credit`.`createdAt` AS `createdAt`
        FROM
          `pop`.`credit`
        WHERE
          `pop`.`credit`.`type` = 'winning'
          AND `pop`.`credit`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY
        GROUP BY
          `pop`.`credit`.`userId`
      ) `gw` ON(`gw`.`userId` = `pop`.`user`.`id`)
    )
    LEFT JOIN `pop`.`userprofile` ON(`pop`.`user`.`id` = `pop`.`userprofile`.`userId`)
  )