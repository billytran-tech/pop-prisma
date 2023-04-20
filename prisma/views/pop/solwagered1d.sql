SELECT
  `pop`.`user`.`id` AS `userId`,
  `pop`.`user`.`wallet` AS `wallet`,
  `pop`.`userprofile`.`name` AS `name`,
  IFNULL(`sw`.`totalSolWagered`, 0) AS `amount`,
  IFNULL(`sw`.`createdAt`, `pop`.`user`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`user`
      LEFT JOIN (
        SELECT
          `pop`.`debit`.`userId` AS `userId`,
          sum(`pop`.`debit`.`amount`) AS `totalSolWagered`,
          `pop`.`debit`.`createdAt` AS `createdAt`
        FROM
          `pop`.`debit`
        WHERE
          `pop`.`debit`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY
        GROUP BY
          `pop`.`debit`.`userId`
      ) `sw` ON(`sw`.`userId` = `pop`.`user`.`id`)
    )
    LEFT JOIN `pop`.`userprofile` ON(`pop`.`user`.`id` = `pop`.`userprofile`.`userId`)
  )