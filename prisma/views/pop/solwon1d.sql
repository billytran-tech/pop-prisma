SELECT
  `pop`.`user`.`id` AS `userId`,
  `pop`.`user`.`wallet` AS `wallet`,
  `pop`.`userprofile`.`name` AS `name`,
  IFNULL(`sw`.`totalSolWon`, 0) AS `amount`,
  IFNULL(`sw`.`createdAt`, `pop`.`user`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`user`
      LEFT JOIN (
        SELECT
          `pop`.`credit`.`userId` AS `userId`,
          sum(`pop`.`credit`.`amount`) AS `totalSolWon`,
          `pop`.`credit`.`createdAt` AS `createdAt`
        FROM
          `pop`.`credit`
        WHERE
          `pop`.`credit`.`type` = 'winning'
          AND `pop`.`credit`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY
        GROUP BY
          `pop`.`credit`.`userId`
      ) `sw` ON(`sw`.`userId` = `pop`.`user`.`id`)
    )
    LEFT JOIN `pop`.`userprofile` ON(`pop`.`user`.`id` = `pop`.`userprofile`.`userId`)
  )